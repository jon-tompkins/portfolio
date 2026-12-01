'use client';

import { useMemo, useState } from 'react';
import type { Ask } from '@/lib/hq/asks';
import type { AnswerResult } from '@/lib/hq/submit';

type Pick = { optionKey?: string; note: string };

const STATUS_STYLE: Record<AnswerResult['status'], string> = {
  recorded: 'text-emerald-300',
  noted: 'text-emerald-300',
  label_removed: 'text-emerald-300',
  already_answered: 'text-amber-300',
  failed: 'text-red-300',
};

export function Inbox({ asks }: { asks: Ask[] }) {
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [results, setResults] = useState<Record<string, AnswerResult>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const groups = useMemo(() => {
    const m = new Map<string, Ask[]>();
    for (const a of asks) m.set(a.project, [...(m.get(a.project) ?? []), a]);
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [asks]);

  const selected = asks.filter((a) => picks[a.id]?.optionKey && !isDone(results[a.id]));

  const setPick = (id: string, p: Partial<Pick>) =>
    setPicks((s) => ({ ...s, [id]: { ...(s[id] ?? { note: '' }), ...p } }));

  async function submit() {
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch('/api/hq/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: selected.map((a) => ({
            repo: a.repo,
            number: a.number,
            optionKey: picks[a.id].optionKey,
            note: picks[a.id].note.trim() || undefined,
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { results?: AnswerResult[]; error?: string };
      if (!res.ok || !data.results) throw new Error(data.error ?? `HTTP ${res.status}`);
      setResults((r) => ({ ...r, ...Object.fromEntries(data.results!.map((x) => [x.id, x])) }));
    } catch (e) {
      // Picks stay in the form so nothing has to be re-entered.
      setError(e instanceof Error ? e.message : 'Submit failed');
    } finally {
      setBusy(false);
    }
  }

  if (asks.length === 0) return <p className="text-zinc-400">Nothing waiting on you.</p>;

  const done = Object.values(results).filter(isDone).length;
  const failed = Object.values(results).filter((r) => r.status === 'failed').length;

  return (
    <>
      {groups.map(([project, items]) => (
        <section key={project} className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">
            {project} <span className="font-normal">({items.length})</span>
          </h2>
          <div className="flex flex-col gap-4">
            {items.map((a) => (
              <AskCard
                key={a.id}
                ask={a}
                pick={picks[a.id]}
                result={results[a.id]}
                onPick={(p) => setPick(a.id, p)}
              />
            ))}
          </div>
        </section>
      ))}

      <div className="fixed inset-x-0 bottom-0 border-t border-zinc-800 bg-zinc-950/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="text-sm text-zinc-400" aria-live="polite">
            {error ? (
              <span className="text-red-300">{error}</span>
            ) : Object.keys(results).length ? (
              `${done} recorded${failed ? `, ${failed} failed` : ''}`
            ) : (
              `${selected.length} selected`
            )}
          </p>
          <button
            onClick={submit}
            disabled={busy || selected.length === 0}
            className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 disabled:opacity-40"
          >
            {busy ? 'Submitting…' : `Submit ${selected.length || ''}`.trim()}
          </button>
        </div>
      </div>
    </>
  );
}

const isDone = (r?: AnswerResult) => !!r && r.status !== 'failed';

function AskCard({
  ask,
  pick,
  result,
  onPick,
}: {
  ask: Ask;
  pick?: Pick;
  result?: AnswerResult;
  onPick: (p: Partial<Pick>) => void;
}) {
  const locked = isDone(result);
  return (
    <article className={`rounded-xl border p-4 ${locked ? 'border-emerald-700/50 opacity-70' : 'border-zinc-800 bg-zinc-900/50'}`}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-medium">{ask.title}</h3>
        <a href={ask.url} target="_blank" rel="noreferrer" className="text-xs text-zinc-400 underline">
          {ask.repo.split('/')[1]}#{ask.number}
        </a>
      </div>

      <div className="mb-3 whitespace-pre-wrap break-words text-sm text-zinc-300">{ask.context}</div>

      {!ask.parsed && (
        <details className="mb-3 text-sm">
          <summary className="cursor-pointer text-zinc-400">Couldn&apos;t read options from this issue. Full body</summary>
          <div className="mt-2 whitespace-pre-wrap break-words text-zinc-300">{ask.body}</div>
        </details>
      )}

      {ask.updates.length > 0 && (
        <details className="mb-3 text-sm">
          <summary className="cursor-pointer text-zinc-400">Latest comments ({ask.updates.length})</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {ask.updates.map((c) => (
              <li key={c.id} className="whitespace-pre-wrap break-words rounded border border-zinc-800 p-2 text-zinc-300">
                <span className="text-xs text-zinc-500">{c.author}: </span>
                {c.body}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div role="radiogroup" aria-label="Options" className="mb-3 flex flex-col gap-2">
        {ask.options.map((o) => {
          const on = pick?.optionKey === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={locked}
              onClick={() => onPick({ optionKey: on ? undefined : o.key })}
              className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                on ? 'border-emerald-400 bg-emerald-500/15' : 'border-zinc-700 hover:border-zinc-500'
              }`}
            >
              <span className="mr-2 font-semibold">{o.key}</span>
              {o.label}
              {o.recommended && (
                <span className="ml-2 rounded bg-sky-500/20 px-1.5 py-0.5 text-xs text-sky-300">Bot&apos;s pick</span>
              )}
              {o.detail && o.detail !== o.label && (
                <span className="mt-1 block text-xs text-zinc-400">{o.detail}</span>
              )}
            </button>
          );
        })}
      </div>

      {(ask.default || ask.unblocks) && (
        <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-zinc-400">
          {ask.default && (
            <>
              <dt className="font-medium">Default</dt>
              <dd>{ask.default}</dd>
            </>
          )}
          {ask.unblocks && (
            <>
              <dt className="font-medium">Unblocks</dt>
              <dd>{ask.unblocks}</dd>
            </>
          )}
        </dl>
      )}

      <textarea
        value={pick?.note ?? ''}
        onChange={(e) => onPick({ note: e.target.value })}
        disabled={locked}
        maxLength={2000}
        rows={2}
        placeholder="Optional note"
        aria-label={`Note for ${ask.title}`}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-sm placeholder:text-zinc-600"
      />

      {result && (
        <p className={`mt-2 text-sm ${STATUS_STYLE[result.status]}`}>
          {result.message}{' '}
          {result.commentUrl && (
            <a href={result.commentUrl} target="_blank" rel="noreferrer" className="underline">
              comment
            </a>
          )}
        </p>
      )}
    </article>
  );
}
