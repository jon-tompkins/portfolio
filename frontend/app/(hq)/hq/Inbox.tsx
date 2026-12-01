'use client';

import { useMemo, useState } from 'react';
import type { AnswerResult, Ask, AskOption } from '@/lib/hq/types';

// Mirrors FALLBACK_OPTIONS in lib/hq/parse.ts (kept here so no server code ships to the browser).
const FALLBACK: AskOption[] = [
  { key: 'approve', label: 'Approve' },
  { key: 'deny', label: 'Deny' },
  { key: 'comment', label: 'Comment only', detail: 'Posts your note. Keeps the needs-jonto label.' },
];

type Draft = { key?: string; note: string };

const URL_RE = /(https?:\/\/[^\s<>()"'`]+[^\s<>()"'`.,;:!?])/g;

/** Plain text with clickable links. No HTML from issues is ever injected. */
function Text({ value, className = '' }: { value: string; className?: string }) {
  const parts = value.split(URL_RE);
  return (
    <div className={`whitespace-pre-wrap break-words ${className}`}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <a key={i} href={p} target="_blank" rel="noreferrer noopener" className="text-sky-400 underline underline-offset-2">
            {p}
          </a>
        ) : (
          <span key={i}>{p.replace(/\*\*/g, '')}</span>
        ),
      )}
    </div>
  );
}

const STATUS_STYLE: Record<AnswerResult['status'], string> = {
  recorded: 'border-emerald-700 bg-emerald-950/40 text-emerald-300',
  already_answered: 'border-emerald-800 bg-emerald-950/30 text-emerald-400',
  commented: 'border-sky-800 bg-sky-950/40 text-sky-300',
  failed: 'border-red-700 bg-red-950/40 text-red-300',
};
const STATUS_WORD: Record<AnswerResult['status'], string> = {
  recorded: 'Recorded',
  already_answered: 'Already answered',
  commented: 'Comment posted',
  failed: 'Failed',
};

function AskCard({
  ask,
  draft,
  result,
  onPick,
  onNote,
}: {
  ask: Ask;
  draft: Draft;
  result?: AnswerResult;
  onPick: (key: string) => void;
  onNote: (note: string) => void;
}) {
  const options = ask.parsed ? ask.options : FALLBACK;
  const done = result && result.status !== 'failed';
  return (
    <article
      id={ask.id}
      className={`rounded-2xl border p-4 sm:p-5 ${done ? 'border-emerald-900/60 bg-zinc-900/30 opacity-70' : 'border-zinc-800 bg-zinc-900/60'}`}
    >
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-semibold leading-snug sm:text-lg">{ask.title}</h3>
        <a href={ask.url} target="_blank" rel="noreferrer noopener" className="shrink-0 text-xs text-sky-400 underline underline-offset-2">
          {ask.repo}#{ask.number}
        </a>
      </header>

      <Text value={ask.context} className="text-sm leading-relaxed text-zinc-200" />

      {!ask.parsed && (
        <p className="mt-3 rounded-lg border border-amber-800/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-300">
          Couldn&apos;t read options from this issue, so the full body is shown above. Pick Approve, Deny, or Comment only.
        </p>
      )}

      {(ask.default || ask.unblocks) && (
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {ask.default && (
            <div className="rounded-lg bg-zinc-950/60 px-3 py-2">
              <dt className="text-xs uppercase tracking-wide text-zinc-500">Default</dt>
              <dd><Text value={ask.default} className="text-zinc-300" /></dd>
            </div>
          )}
          {ask.unblocks && (
            <div className="rounded-lg bg-zinc-950/60 px-3 py-2">
              <dt className="text-xs uppercase tracking-wide text-zinc-500">Unblocks</dt>
              <dd><Text value={ask.unblocks} className="text-zinc-300" /></dd>
            </div>
          )}
        </dl>
      )}

      <div role="radiogroup" aria-label={`Options for ${ask.title}`} className="mt-4 grid gap-2">
        {options.map((o) => {
          const on = draft.key === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={done}
              onClick={() => onPick(o.key)}
              className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                on ? 'border-sky-400 bg-sky-950/60 ring-1 ring-sky-400' : 'border-zinc-700 bg-zinc-950/40 hover:border-zinc-500'
              } disabled:cursor-not-allowed`}
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 font-mono text-xs text-zinc-300">{o.key}</span>
                <span className="font-medium">{o.label}</span>
                {o.recommended && (
                  <span className="rounded-full bg-emerald-900/70 px-2 py-0.5 text-xs font-medium text-emerald-300">Bot&apos;s pick</span>
                )}
              </span>
              {o.detail && <span className="mt-1 block text-sm leading-snug text-zinc-400">{o.detail}</span>}
            </button>
          );
        })}
      </div>

      <label className="mt-3 block">
        <span className="sr-only">Note</span>
        <textarea
          value={draft.note}
          disabled={done}
          onChange={(e) => onNote(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder={draft.key === 'comment' ? 'Note (required for Comment only)' : 'Optional note'}
          className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-sm placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
        />
      </label>

      {(ask.parsed || ask.recentComments.length > 0) && (
        <details className="mt-2 text-sm text-zinc-400">
          <summary className="cursor-pointer select-none text-xs text-zinc-500">
            Full issue{ask.recentComments.length ? ` and ${ask.recentComments.length} recent comment${ask.recentComments.length > 1 ? 's' : ''}` : ''}
          </summary>
          {ask.parsed && <Text value={ask.body} className="mt-2 rounded-lg bg-zinc-950/60 p-3 font-mono text-xs" />}
          {ask.recentComments.map((c, i) => (
            <div key={i} className="mt-2 rounded-lg bg-zinc-950/60 p-3">
              <div className="mb-1 text-xs text-zinc-500">
                {c.author} · {new Date(c.createdAt).toLocaleString('en-US', { timeZone: 'America/New_York' })} ET
              </div>
              <Text value={c.body} className="text-xs" />
            </div>
          ))}
        </details>
      )}

      {result && (
        <p className={`mt-3 rounded-lg border px-3 py-2 text-sm ${STATUS_STYLE[result.status]}`}>
          <strong>{STATUS_WORD[result.status]}.</strong> {result.message}{' '}
          {result.url && (
            <a href={result.url} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2">
              View
            </a>
          )}
        </p>
      )}
    </article>
  );
}

export default function Inbox({ initialAsks, loadError, login }: { initialAsks: Ask[]; loadError: string | null; login: string }) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [results, setResults] = useState<Record<string, AnswerResult>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const m = new Map<string, Ask[]>();
    for (const a of initialAsks) m.set(a.project, [...(m.get(a.project) || []), a]);
    return [...m.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([project, asks]) => [project, asks.sort((x, y) => x.repo.localeCompare(y.repo) || x.number - y.number)] as const);
  }, [initialAsks]);

  const pending = initialAsks.filter((a) => {
    const d = drafts[a.id];
    const r = results[a.id];
    return d?.key && (!r || r.status === 'failed');
  });
  const missingNote = pending.filter((a) => drafts[a.id]?.key === 'comment' && !drafts[a.id]?.note.trim());
  const answeredCount = Object.values(results).filter((r) => r.status !== 'failed').length;
  const failedCount = Object.values(results).filter((r) => r.status === 'failed').length;

  const setDraft = (id: string, patch: Partial<Draft>) =>
    setDrafts((d) => ({ ...d, [id]: { note: d[id]?.note ?? '', key: d[id]?.key, ...patch } }));

  async function submit() {
    if (!pending.length || missingNote.length) return;
    setBusy(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/hq/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: pending.map((a) => ({ id: a.id, key: drafts[a.id].key, note: drafts[a.id].note.trim() || undefined })),
        }),
      });
      if (res.status === 401) throw new Error('Session expired. Sign in again; your picks are still here.');
      const data = (await res.json()) as { results?: AnswerResult[]; error?: string };
      if (!res.ok || !data.results) throw new Error(data.error || `Submit failed (${res.status}).`);
      setResults((r) => {
        const next = { ...r };
        for (const x of data.results!) next[x.id] = x;
        return next;
      });
    } catch (e) {
      // Nothing is cleared on failure.
      setSubmitError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pb-32">
      <header className="sticky top-0 z-10 border-b border-zinc-900 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">HQ inbox</h1>
            <p className="text-xs text-zinc-500">
              {initialAsks.length} open ask{initialAsks.length === 1 ? '' : 's'} · signed in as {login}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a href="/hq" className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs hover:bg-zinc-900">Reload</a>
            <form action="/api/hq/auth/logout" method="post">
              <button className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs hover:bg-zinc-900">Sign out</button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-4">
        {loadError && (
          <p className="mb-4 rounded-lg border border-red-800 bg-red-950/40 px-3 py-2 text-sm text-red-300">
            Couldn&apos;t load asks: {loadError}
          </p>
        )}
        {!loadError && initialAsks.length === 0 && <p className="py-16 text-center text-zinc-500">Nothing needs you right now.</p>}

        {groups.map(([project, asks]) => (
          <section key={project} className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
              {project} <span className="text-zinc-700">· {asks.length}</span>
            </h2>
            <div className="grid gap-4">
              {asks.map((a) => (
                <AskCard
                  key={a.id}
                  ask={a}
                  draft={drafts[a.id] || { note: '' }}
                  result={results[a.id]}
                  onPick={(key) => setDraft(a.id, { key: drafts[a.id]?.key === key ? undefined : key })}
                  onNote={(note) => setDraft(a.id, { note })}
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0 text-xs text-zinc-400">
            {submitError ? (
              <span className="text-red-300">{submitError}</span>
            ) : missingNote.length ? (
              <span className="text-amber-300">Add a note to each Comment only answer.</span>
            ) : (
              <>
                {pending.length} selected
                {answeredCount > 0 && <> · {answeredCount} recorded</>}
                {failedCount > 0 && <span className="text-red-300"> · {failedCount} failed</span>}
              </>
            )}
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={busy || !pending.length || missingNote.length > 0}
            className="shrink-0 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {busy ? 'Submitting…' : `Submit${pending.length ? ` ${pending.length}` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}
