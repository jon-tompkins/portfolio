import { unstable_cache } from 'next/cache';
// TVL radar: DefiLlama protocols with confirmed-live tokens (DexScreener), small caps, real TVL.
export type RadarRow = {
  name: string; slug: string; category: string; chains: string[];
  tvl: number; change1d: number | null; change7d: number | null;
  mcap: number; fdv: number | null; tvlMcap: number;
  token: { chain: string; address: string; symbol: string; liquidity: number; vol24h: number; priceChange24h: number | null; pairUrl: string };
  website: string | null; twitter: string | null; llamaUrl: string;
};

export const FILTERS = { minTvl: 100_000, maxMcap: 10_000_000, minLiquidity: 10_000 };

// DefiLlama chain name -> DexScreener chainId
const DS_CHAIN: Record<string, string> = {
  ethereum: 'ethereum', base: 'base', bsc: 'bsc', binance: 'bsc', arbitrum: 'arbitrum', polygon: 'polygon',
  optimism: 'optimism', avalanche: 'avalanche', solana: 'solana', fantom: 'fantom', linea: 'linea',
  blast: 'blast', scroll: 'scroll', mantle: 'mantle', sonic: 'sonic', hyperliquid: 'hyperevm', berachain: 'berachain',
};

type Llama = { name: string; slug: string; category?: string; chains?: string[]; chain?: string; tvl?: number; change_1d?: number; change_7d?: number;
  mcap?: number; address?: string | null; url?: string; twitter?: string | null; symbol?: string };

function resolveToken(p: Llama): { chain: string; address: string } | null {
  if (!p.address || !p.address.length) return null;
  const parts = p.address.split(':');
  const [c, a] = parts.length > 1 ? [parts[0].toLowerCase(), parts.slice(1).join(':')] : [(p.chain || '').toLowerCase(), parts[0]];
  const chain = DS_CHAIN[c];
  if (!chain || !a || a === '-') return null;
  return { chain, address: a };
}

async function computeRadar(): Promise<{ rows: RadarRow[]; scanned: number; generatedAt: string }> {
  const res = await fetch('https://api.llama.fi/protocols', { cache: 'no-store' });
  const all: Llama[] = await res.json();
  const cand = all
    .filter((p) => (p.tvl ?? 0) > FILTERS.minTvl && (p.mcap ?? 0) > 0 && (p.mcap ?? 0) < FILTERS.maxMcap)
    .map((p) => ({ p, t: resolveToken(p) }))
    .filter((x): x is { p: Llama; t: { chain: string; address: string } } => !!x.t);

  // batch DexScreener lookups per chain (30 addresses max per call)
  const byChain = new Map<string, string[]>();
  for (const { t } of cand) byChain.set(t.chain, [...(byChain.get(t.chain) ?? []), t.address]);
  const pairs = new Map<string, any>(); // key chain:address(lower) -> best pair by liquidity
  await Promise.all(
    [...byChain].flatMap(([chain, addrs]) => {
      const chunks: string[][] = [];
      for (let i = 0; i < addrs.length; i += 30) chunks.push(addrs.slice(i, i + 30));
      return chunks.map(async (ch) => {
        try {
          const r = await fetch(`https://api.dexscreener.com/tokens/v1/${chain}/${ch.join(',')}`, { cache: 'no-store' });
          if (!r.ok) return;
          const list: any[] = await r.json();
          for (const pr of list) {
            const k = `${chain}:${String(pr.baseToken?.address).toLowerCase()}`;
            const cur = pairs.get(k);
            if (!cur || (pr.liquidity?.usd ?? 0) > (cur.liquidity?.usd ?? 0)) pairs.set(k, pr);
          }
        } catch {}
      });
    }),
  );

  const rows: RadarRow[] = [];
  for (const { p, t } of cand) {
    const pr = pairs.get(`${t.chain}:${t.address.toLowerCase()}`);
    const liq = pr?.liquidity?.usd ?? 0;
    if (!pr || liq < FILTERS.minLiquidity) continue; // not a confirmed live, tradeable token
    const tw = p.twitter || (pr.info?.socials ?? []).find((s: any) => s.type === 'twitter')?.url?.split('/').pop() || null;
    rows.push({
      name: p.name, slug: p.slug, category: p.category ?? '', chains: p.chains ?? [],
      tvl: p.tvl!, change1d: p.change_1d ?? null, change7d: p.change_7d ?? null,
      mcap: p.mcap!, fdv: pr.fdv ?? null, tvlMcap: p.tvl! / p.mcap!,
      token: { chain: t.chain, address: t.address, symbol: pr.baseToken?.symbol ?? p.symbol ?? '', liquidity: liq,
        vol24h: pr.volume?.h24 ?? 0, priceChange24h: pr.priceChange?.h24 ?? null, pairUrl: pr.url },
      website: p.url || pr.info?.websites?.[0]?.url || null, twitter: tw, llamaUrl: `https://defillama.com/protocol/${p.slug}`,
    });
  }
  rows.sort((a, b) => (b.change7d ?? -999) - (a.change7d ?? -999));
  return { rows, scanned: all.length, generatedAt: new Date().toISOString() };
}

export const getRadar = unstable_cache(computeRadar, ['tvl-radar-v1'], { revalidate: 1800 });
