// Pure answer rules for /api/hq/answers and the inbox.
// A real option is a decision: the server comments and removes needs-jonto.
// A note with no option, or the comment key, is a comment: every label stays.
// Safe to import from the client. This file does not read env or call GitHub.

import { COMMENT_ONLY, optionsFor, parseAskBody } from './parse';
import type { AnswerInput } from './types';

const NOTE_LIMIT = 2000;

export type ResolvedAnswer =
  | { ok: true; mode: 'decision'; key: string; label: string; note: string }
  | { ok: true; mode: 'comment'; key: 'comment'; label: string; note: string }
  | { ok: false; message: string };

function noteText(note: unknown): string {
  return (typeof note === 'string' ? note : '').slice(0, NOTE_LIMIT).trim();
}

/**
 * What one card submits. Null when there is nothing to send
 * (no option, or Comment only with an empty note).
 * A note with no option uses the comment key.
 */
export function answerPayload(draft: { key?: string; note?: string } | null | undefined): { key: string; note?: string } | null {
  if (!draft) return null;
  const note = (draft.note ?? '').trim();
  const key = (draft.key ?? '').trim();
  if (key === COMMENT_ONLY.key) {
    if (!note) return null;
    return { key: COMMENT_ONLY.key, note };
  }
  if (key) return note ? { key, note } : { key };
  if (!note) return null;
  return { key: COMMENT_ONLY.key, note };
}

/**
 * Server-side check against the issue body.
 * `comment` is accepted even when the parsed options do not include it,
 * and it never becomes a decision. Any other key must still be an option on the issue.
 */
export function resolveAnswer(body: string | null | undefined, key: string | undefined, note: unknown): ResolvedAnswer {
  const text = noteText(note);
  const k = (typeof key === 'string' ? key : '').trim();
  if (!k) {
    if (!text) return { ok: false, message: 'Pick an option or write a note.' };
    return { ok: true, mode: 'comment', key: 'comment', label: COMMENT_ONLY.label, note: text };
  }
  if (k === COMMENT_ONLY.key) {
    if (!text) return { ok: false, message: 'Comment only needs a note.' };
    return { ok: true, mode: 'comment', key: 'comment', label: COMMENT_ONLY.label, note: text };
  }
  const opt = optionsFor(parseAskBody(body)).find((o) => o.key === k);
  if (!opt) return { ok: false, message: 'That option is no longer in the issue. Reload and pick again.' };
  return { ok: true, mode: 'decision', key: opt.key, label: opt.label, note: text };
}

/** Null when the body is not `{ answers: [...] }`. Drops malformed items. Caps at 100. */
export function normalizeAnswers(input: unknown): AnswerInput[] | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = (input as { answers?: unknown }).answers;
  if (!Array.isArray(raw)) return null;
  const out: AnswerInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    if (typeof o.id !== 'string' || !o.id) continue;
    if (o.key !== undefined && typeof o.key !== 'string') continue;
    if (o.note !== undefined && typeof o.note !== 'string') continue;
    if (typeof o.key !== 'string' && typeof o.note !== 'string') continue;
    const answer: AnswerInput = { id: o.id };
    if (typeof o.key === 'string') answer.key = o.key;
    if (typeof o.note === 'string') answer.note = o.note;
    out.push(answer);
    if (out.length >= 100) break;
  }
  return out;
}
