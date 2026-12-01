import 'server-only';
import { HQ_LABEL } from './config';
import { GitHubError, type HqGitHub } from './github';
import { COMMENT_ONLY_KEY, parseAsk } from './parse';

export type Answer = { repo: string; number: number; optionKey: string; note?: string };

export type AnswerResult = {
  id: string;
  status:
    | 'recorded' // commented + label removed
    | 'noted' // comment-only note posted, label left in place
    | 'label_removed' // decision comment already existed; only removed the label
    | 'already_answered' // label already gone or issue closed: nothing written
    | 'failed';
  message: string;
  commentUrl?: string;
};

export const DECISION_PREFIX = "Jonto's decision (via HQ inbox, ";
export const NOTE_PREFIX = "Jonto's note (via HQ inbox, ";

const MAX_NOTE = 2000;

/** "Dec 1, 2026, 11:05 AM ET" */
export function formatEt(d: Date): string {
  const s = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
  return `${s} ET`;
}

export function decisionComment(key: string, label: string, note: string | undefined, now: Date): string {
  const head = `${DECISION_PREFIX}${formatEt(now)}): ${key} — ${label}`;
  return note ? `${head}\n\n${note}` : head;
}

/**
 * Records one answer. Writes only: one comment, and removal of the
 * `needs-jonto` label. Never closes, merges, deploys or touches other labels.
 * Safe to retry: an issue without the label is reported, not re-commented.
 */
export async function submitAnswer(gh: HqGitHub, a: Answer, now = new Date()): Promise<AnswerResult> {
  const id = `${a.repo}#${a.number}`;
  try {
    const note = a.note?.trim().slice(0, MAX_NOTE) || undefined;
    const issue = await gh.getIssue(a.repo, a.number);
    if (issue.state !== 'open' || !issue.labels.includes(HQ_LABEL)) {
      return { id, status: 'already_answered', message: issue.state !== 'open' ? 'Issue is closed; nothing written.' : `No ${HQ_LABEL} label anymore; nothing written.` };
    }

    // Options come from the current issue body, never from the browser.
    const options = parseAsk(issue.body).options;
    const opt = options.find((o) => o.key.toLowerCase() === a.optionKey.toLowerCase());
    if (!opt) return { id, status: 'failed', message: `Option "${a.optionKey}" is not offered on this issue anymore. Reload and pick again.` };

    if (opt.key === COMMENT_ONLY_KEY) {
      if (!note) return { id, status: 'failed', message: 'Comment only needs a note.' };
      const c = await gh.addComment(a.repo, a.number, `${NOTE_PREFIX}${formatEt(now)}):\n\n${note}`);
      return { id, status: 'noted', message: `Note posted; ${HQ_LABEL} left on.`, commentUrl: c.url };
    }

    // Idempotency: a previous submit may have commented and then failed to
    // remove the label. Don't comment twice.
    const recent = await gh.listComments(a.repo, a.number, 30);
    const prior = recent.reverse().find((c) => c.body.startsWith(DECISION_PREFIX));
    if (prior) {
      const removed = await gh.removeAskLabel(a.repo, a.number);
      return {
        id,
        status: removed ? 'label_removed' : 'already_answered',
        message: removed ? 'A decision comment already existed; removed the label only.' : 'Already answered; nothing written.',
        commentUrl: prior.url,
      };
    }

    const c = await gh.addComment(a.repo, a.number, decisionComment(opt.key, opt.label, note, now));
    const removed = await gh.removeAskLabel(a.repo, a.number);
    return {
      id,
      status: 'recorded',
      message: removed ? `Commented and removed ${HQ_LABEL}.` : `Commented; ${HQ_LABEL} was already gone.`,
      commentUrl: c.url,
    };
  } catch (e) {
    const msg = e instanceof GitHubError ? e.message : 'Unexpected error';
    return { id, status: 'failed', message: msg };
  }
}
