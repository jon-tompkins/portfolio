import type { Metadata } from 'next';
import { getRadar, FILTERS } from '@/lib/tvlRadar';

export const revalidate = 1800;
export const metadata: Metadata = { title: 'TVL Radar', robots: { index: false } };

const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${Math.round(n / 1e3)}k`);
const pct = (n: number | null) => (n == null ? '–' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`);
const tone = (n: number | null) => (n == null ? 'text-zinc-500' : n > 0 ? 'text-emerald-400' : 'text-red-400');

export default async function Radar() {
  const { rows, scanned, generatedAt } = await getRadar();
  return (
    <main className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold">TVL Radar</h1>
      <p className="text-sm text-zinc-400 mt-1">
        DefiLlama protocols with a confirmed live token (DexScreener liquidity ≥ {usd(FILTERS.minLiquidity)}), TVL &gt; {usd(FILTERS.minTvl)}, token mcap &lt; {usd(FILTERS.maxMcap)}.
        Sorted by 7d TVL change. {rows.length} matches from {scanned.toLocaleString()} protocols · updated {new Date(generatedAt).toUTCString()}.
      </p>
      <div className="overflow-x-auto mt-6">
        <table className="w-full text-sm">
          <thead className="text-zinc-500 text-left">
            <tr className="border-b border-zinc-800">
              <th className="py-2 pr-3">Protocol</th><th className="pr-3 text-right">TVL</th><th className="pr-3 text-right">7d</th><th className="pr-3 text-right">1d</th>
              <th className="pr-3 text-right">Mcap</th><th className="pr-3 text-right">TVL/Mcap</th><th className="pr-3 text-right">Liq</th><th className="pr-3 text-right">Vol 24h</th>
              <th className="pr-3 text-right">Px 24h</th><th>Verify</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} className="border-b border-zinc-900 hover:bg-zinc-900/50">
                <td className="py-2 pr-3">
                  <div className="font-medium">{r.name} <span className="text-zinc-500">${r.token.symbol}</span></div>
                  <div className="text-xs text-zinc-500">{r.category} · {r.token.chain}</div>
                </td>
                <td className="pr-3 text-right">{usd(r.tvl)}</td>
                <td className={`pr-3 text-right ${tone(r.change7d)}`}>{pct(r.change7d)}</td>
                <td className={`pr-3 text-right ${tone(r.change1d)}`}>{pct(r.change1d)}</td>
                <td className="pr-3 text-right">{usd(r.mcap)}</td>
                <td className="pr-3 text-right">{r.tvlMcap.toFixed(1)}x</td>
                <td className="pr-3 text-right">{usd(r.token.liquidity)}</td>
                <td className="pr-3 text-right">{usd(r.token.vol24h)}</td>
                <td className={`pr-3 text-right ${tone(r.token.priceChange24h)}`}>{pct(r.token.priceChange24h)}</td>
                <td className="space-x-2 whitespace-nowrap text-xs">
                  {r.website && <a className="text-sky-400 hover:underline" href={r.website} target="_blank" rel="noreferrer">site</a>}
                  {r.twitter && <a className="text-sky-400 hover:underline" href={`https://x.com/${r.twitter.replace(/^https?:\/\/(x|twitter)\.com\//, '')}`} target="_blank" rel="noreferrer">X</a>}
                  <a className="text-sky-400 hover:underline" href={r.token.pairUrl} target="_blank" rel="noreferrer">chart</a>
                  <a className="text-sky-400 hover:underline" href={r.llamaUrl} target="_blank" rel="noreferrer">llama</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-zinc-600 mt-6">Mcap is DefiLlama&apos;s figure and can be wrong; always check the chart. Not financial advice.</p>
    </main>
  );
}
