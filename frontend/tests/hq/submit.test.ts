import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { HQ_LABEL } from '@/lib/hq/config';
import type { GhComment, GhIssue, HqGitHub } from '@/lib/hq/github';
import { DECISION_PREFIX, formatEt, submitAnswer } from '@/lib/hq/submit';

const body = readFileSync('tests/hq/fixture-inline.md', 'utf8');
const NOW = new Date('2026-12-01T16:05:00Z');

/** In-memory GitHub that records every write. */
function fakeGitHub(issue: Partial<GhIssue> = {}) {
  const state = {
    issue: { repo: 'jon-tompkins/junto', number: 166, title: 't', body, url: 'u', state: 'open', labels: [HQ_LABEL, 'claude'], updatedAt: '', ...issue } as GhIssue,
    comments: [] as GhComment[],
    writes: [] as string[],
  };
  const gh: HqGitHub = {
    searchAsks: async () => [state.issue],
    getIssue: async () => structuredClone(state.issue),
    listComments: async () => structuredClone(state.comments),
    addComment: async (_r, _n, b) => {
      state.writes.push(`comment:${b}`);
      const c = { id: state.comments.length + 1, body: b, author: 'bot', createdAt: '', url: `c${state.comments.length + 1}` };
      state.comments.push(c);
      return c;
    },
    removeAskLabel: async () => {
      state.writes.push('unlabel');
      const had = state.issue.labels.includes(HQ_LABEL);
      state.issue.labels = state.issue.labels.filter((l) => l !== HQ_LABEL);
      return had;
    },
  };
  return { gh, state };
}

describe('submitAnswer', () => {
  let f: ReturnType<typeof fakeGitHub>;
  beforeEach(() => {
    f = fakeGitHub();
  });

  it('comments in the exact shape and removes only needs-jonto', async () => {
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'a', note: '  ship it  ' }, NOW);
    expect(r.status).toBe('recorded');
    expect(f.state.writes).toEqual([
      `comment:Jonto's decision (via HQ inbox, ${formatEt(NOW)}): A — Merge as is\n\nship it`,
      'unlabel',
    ]);
    expect(formatEt(NOW)).toBe('Dec 1, 2026, 11:05 AM ET');
    expect(f.state.issue.labels).toEqual(['claude']);
    expect(f.state.issue.state).toBe('open');
  });

  it('is idempotent: a second submit writes nothing', async () => {
    await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'A' }, NOW);
    const n = f.state.writes.length;
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'A' }, NOW);
    expect(r.status).toBe('already_answered');
    expect(f.state.writes.length).toBe(n);
  });

  it('does not comment twice when an earlier submit commented but the label stayed', async () => {
    f.state.comments.push({ id: 9, body: `${DECISION_PREFIX}x): A — Merge as is`, author: 'bot', createdAt: '', url: 'old' });
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'B' }, NOW);
    expect(r).toMatchObject({ status: 'label_removed', commentUrl: 'old' });
    expect(f.state.writes).toEqual(['unlabel']);
  });

  it('writes nothing on closed issues', async () => {
    f = fakeGitHub({ state: 'closed' });
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'A' }, NOW);
    expect(r.status).toBe('already_answered');
    expect(f.state.writes).toEqual([]);
  });

  it('rejects options the issue does not offer', async () => {
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'Z' }, NOW);
    expect(r.status).toBe('failed');
    expect(f.state.writes).toEqual([]);
  });

  it('uses Approve / Deny / Comment only for unparsed issues; comment only keeps the label', async () => {
    f = fakeGitHub({ body: 'Is this ok?' });
    expect((await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 1, optionKey: 'comment' }, NOW)).status).toBe('failed');
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 1, optionKey: 'comment', note: 'later' }, NOW);
    expect(r.status).toBe('noted');
    expect(f.state.issue.labels).toContain(HQ_LABEL);
    const d = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 1, optionKey: 'approve' }, NOW);
    expect(d.status).toBe('recorded');
    expect(f.state.writes.at(-2)).toMatch(/: approve — Approve$/);
  });

  it('reports GitHub errors as failed without throwing', async () => {
    f.gh.addComment = async () => {
      const { GitHubError } = await import('@/lib/hq/github');
      throw new GitHubError(403, 'GitHub 403 on POST /repos/x');
    };
    const r = await submitAnswer(f.gh, { repo: 'jon-tompkins/junto', number: 166, optionKey: 'A' }, NOW);
    expect(r).toMatchObject({ status: 'failed', message: 'GitHub 403 on POST /repos/x' });
  });
});
