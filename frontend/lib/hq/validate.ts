import { HQ_ALLOWED_LOGIN } from './config';
import type { Answer } from './submit';

const MAX_ANSWERS = 100;
const REPO_RE = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

/** Validates the batch. Only repos owned by the allowed account can be written. */
export function parseAnswers(input: unknown): Answer[] | null {
  const list = (input as { answers?: unknown })?.answers;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_ANSWERS) return null;
  const out: Answer[] = [];
  for (const a of list as Record<string, unknown>[]) {
    const { repo, number, optionKey, note } = a ?? {};
    if (typeof repo !== 'string' || !REPO_RE.test(repo)) return null;
    if (repo.split('/')[0].toLowerCase() !== HQ_ALLOWED_LOGIN) return null;
    if (typeof number !== 'number' || !Number.isInteger(number) || number < 1) return null;
    if (typeof optionKey !== 'string' || !optionKey || optionKey.length > 40) return null;
    if (note !== undefined && (typeof note !== 'string' || note.length > 2000)) return null;
    out.push({ repo, number, optionKey, note: note as string | undefined });
  }
  return out;
}
