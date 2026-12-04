// Server-side GitHub access for /hq, using HQ_GITHUB_TOKEN.
// Only three write calls exist: comment on an issue, remove the needs-jonto
// label, and nothing else. Never merges, deploys, closes or edits labels.
import { ASK_QUERY, NEEDS_LABEL, OWNER_LOGIN, githubToken } from './config';
import { resolveAnswer } from './answer';
import { parseAskBody } from './parse';
import type { AnswerInput, AnswerResult, Ask, AskComment } from './types';

const API = 'https://api.github.com';
export const DECISION_PREFIX = "Jonto's decision (via HQ inbox, ";

type GhIssue = {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  repository_url: string;
  state: string;
  updated_at: string;
  comments: number;
  labels: ({ name?: string } | string)[];
  pull_request?: unknown;
};
type GhComment = {
  body?: string;
  created_at: string;
  html_url: string;
  user?: { login?: string } | null;
  author_association?: string;
};

// Some of these repos are public, so anyone can comment on an ask. Only a comment from an
// account with write access can count as an HQ decision that was already posted.
const TRUSTED_ASSOCIATIONS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const isHqDecision = (c: GhComment) =>
  (c.body || '').startsWith(DECISION_PREFIX) && TRUSTED_ASSOCIATIONS.has(c.author_association || '');

export class GitHubError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function gh<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = githubToken();
  if (!token) throw new GitHubError('HQ_GITHUB_TOKEN is not set', 500);
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'jonto-hq-inbox',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    let msg = `${res.status}`;
    try {
      const j = await res.json();
      if (j?.message) msg = `${res.status} ${j.message}`;
    } catch {}
    // GitHub answers 403 for a spent rate limit as well as for no access. Callers treat 403
    // as "this token cannot read the repo", so a rate limit must not look like one.
    const limited =
      res.status === 429 ||
      (res.status === 403 && (res.headers?.get('x-ratelimit-remaining') === '0' || res.headers?.has('retry-after') || /rate limit/i.test(msg)));
    if (limited) throw new GitHubError('GitHub rate limit reached. Wait a minute, then reload.', 429);
    throw new GitHubError(`GitHub ${msg}`, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// A repo name, never a path segment like "." or "..".
const REPO_RE = /^(?!\.{1,2}$)[A-Za-z0-9_.-]{1,100}$/;
const repoOf = (repositoryUrl: string) => repositoryUrl.split('/').pop() || '';
const hasLabel = (i: GhIssue) => i.labels.some((l) => (typeof l === 'string' ? l : l.name) === NEEDS_LABEL);

async function listComments(repo: string, n: number, count: number): Promise<GhComment[]> {
  // Newest last; fetch the last page window cheaply.
  const perPage = 100;
  const lastPage = Math.max(1, Math.ceil(count / perPage));
  const page = await gh<GhComment[]>(`/repos/${OWNER_LOGIN}/${repo}/issues/${n}/comments?per_page=${perPage}&page=${lastPage}`);
  if (lastPage > 1 && page.length < 5) {
    const prev = await gh<GhComment[]>(`/repos/${OWNER_LOGIN}/${repo}/issues/${n}/comments?per_page=${perPage}&page=${lastPage - 1}`);
    return [...prev, ...page];
  }
  return page;
}

function projectName(repo: string, title: string): string {
  const m = /^\s*\[([^\]]{1,40})\]/.exec(title);
  return m ? m[1].trim() : repo;
}

/** Every open needs-jonto issue across jon-tompkins repos the token can read. */
export async function fetchAsks(): Promise<Ask[]> {
  const issues: GhIssue[] = [];
  for (let page = 1; page <= 10; page++) {
    const q = encodeURIComponent(ASK_QUERY);
    const r = await gh<{ items: GhIssue[]; total_count: number }>(
      `/search/issues?q=${q}&per_page=100&page=${page}&sort=created&order=asc`,
    );
    issues.push(...r.items);
    if (r.items.length < 100 || issues.length >= r.total_count) break;
  }

  return Promise.all(
    issues
      .filter((i) => !i.pull_request)
      .map(async (i): Promise<Ask> => {
        const repo = repoOf(i.repository_url);
        let recentComments: AskComment[] = [];
        if (i.comments > 0) {
          try {
            const cs = await listComments(repo, i.number, i.comments);
            recentComments = cs.slice(-3).map((c) => ({
              author: c.user?.login || 'unknown',
              createdAt: c.created_at,
              body: c.body || '',
            }));
          } catch {
            recentComments = [];
          }
        }
        const parsed = parseAskBody(i.body);
        return {
          id: `${repo}#${i.number}`,
          repo,
          number: i.number,
          url: i.html_url,
          title: i.title.replace(/^\s*\[[^\]]{1,40}\]\s*/, ''),
          project: projectName(repo, i.title),
          body: i.body || '',
          updatedAt: i.updated_at,
          recentComments,
          ...parsed,
        };
      }),
  );
}

export type OfficeSearchIssue = {
  number: number;
  title: string;
  url: string;
  repo: string;
  labels: string[];
  pullRequest: boolean;
};

function labelsOf(issue: GhIssue): string[] {
  const names: string[] = [];
  for (const label of issue.labels) {
    const name = (typeof label === 'string' ? label : label.name || '').toLowerCase();
    if (name) names.push(name);
  }
  return names;
}

/** Open issues (not pull requests) for one GitHub search query. Read-only. */
export async function searchOpenIssues(query: string): Promise<{ issues: OfficeSearchIssue[]; incomplete: boolean }> {
  const issues: OfficeSearchIssue[] = [];
  let incomplete = false;
  let seen = 0;
  for (let page = 1; page <= 10; page++) {
    const q = encodeURIComponent(query);
    const r = await gh<{ items?: GhIssue[]; total_count?: number; incomplete_results?: boolean }>(
      `/search/issues?q=${q}&per_page=100&page=${page}`,
    );
    if (r.incomplete_results) incomplete = true;
    const batch = r.items ?? [];
    for (const item of batch) {
      const repo = repoOf(item.repository_url);
      if (!repo || !item.number) continue;
      issues.push({
        number: item.number,
        title: item.title || '',
        url: item.html_url,
        repo,
        labels: labelsOf(item),
        pullRequest: Boolean(item.pull_request),
      });
    }
    seen += batch.length;
    const total = r.total_count ?? seen;
    if (batch.length < 100 || seen >= total) break;
  }
  return { issues, incomplete };
}

/**
 * Whether HQ_GITHUB_TOKEN can read this repo.
 * 404 and 403 mean it cannot. Callers must show unknown counts, never zero.
 */
export async function readRepoAccess(repo: string): Promise<'visible' | 'unknown'> {
  if (!REPO_RE.test(repo)) return 'unknown';
  try {
    await gh(`/repos/${OWNER_LOGIN}/${encodeURIComponent(repo)}`);
    return 'visible';
  } catch (e) {
    if (e instanceof GitHubError && (e.status === 404 || e.status === 403)) return 'unknown';
    throw e;
  }
}

export function etStamp(d = new Date()): string {
  const s = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
  return `${s} ET`;
}

export function decisionComment(key: string, label: string, note: string | undefined, when: string): string {
  const head = `${DECISION_PREFIX}${when}): ${key} — ${label}`;
  const n = note?.trim();
  return n ? `${head}\n\nNote: ${n}` : head;
}

function parseId(id: string): { repo: string; number: number } | null {
  const m = /^([^#]+)#(\d{1,7})$/.exec(id);
  if (!m || !REPO_RE.test(m[1])) return null;
  return { repo: m[1], number: Number(m[2]) };
}

/**
 * Records one answer. Idempotent:
 * - label already gone            -> already_answered, no new comment
 * - an HQ decision comment exists -> no second comment; only remove the label
 * - note only, or key "comment"   -> posts the note, keeps every label; skips if the same text is already there
 * A decision comment removes needs-jonto and no other label. A comment never does.
 */
export async function recordAnswer(a: AnswerInput, when = etStamp()): Promise<AnswerResult> {
  const id = String(a.id || '');
  const target = parseId(id);
  if (!target) return { id, status: 'failed', message: 'Bad ask id.' };
  const { repo, number } = target;
  try {
    const issue = await gh<GhIssue>(`/repos/${OWNER_LOGIN}/${repo}/issues/${number}`);
    if (issue.pull_request) return { id, status: 'failed', message: 'That is a pull request, not an ask.' };
    if (issue.state !== 'open') return { id, status: 'failed', message: 'Issue is closed. Nothing was posted.', url: issue.html_url };

    // The option list is read from the issue again. The client's label is never trusted.
    const resolved = resolveAnswer(issue.body, a.key, a.note);
    if (!resolved.ok) return { id, status: 'failed', message: resolved.message, url: issue.html_url };

    const comments = await listComments(repo, number, issue.comments);
    const prior = comments.filter(isHqDecision);

    if (resolved.mode === 'comment') {
      // Post the note and return. Do not touch labels.
      const tail = `): ${resolved.key} — ${resolved.label}\n\nNote: ${resolved.note}`;
      if (prior.some((c) => (c.body || '').endsWith(tail))) {
        return { id, status: 'already_answered', message: 'Same comment is already on the issue.', url: issue.html_url };
      }
      const c = await gh<GhComment>(`/repos/${OWNER_LOGIN}/${repo}/issues/${number}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: decisionComment(resolved.key, resolved.label, resolved.note, when) }),
      });
      return { id, status: 'commented', message: 'Comment posted. needs-jonto kept.', url: c.html_url };
    }

    // Retry after a partial failure: the newest comment on the issue is already
    // this exact HQ decision, so do not post it twice.
    const last = comments[comments.length - 1];
    const sameKey = `): ${resolved.key} — `;
    const priorDecision = last && isHqDecision(last) && (last.body || '').includes(sameKey) ? last : undefined;

    if (!hasLabel(issue)) {
      const answered = priorDecision || prior[prior.length - 1];
      return {
        id,
        status: 'already_answered',
        message: answered ? 'Already answered from HQ. No new comment.' : 'needs-jonto was already removed. No comment posted.',
        url: answered?.html_url || issue.html_url,
      };
    }

    let url = priorDecision?.html_url;
    if (!priorDecision) {
      const c = await gh<GhComment>(`/repos/${OWNER_LOGIN}/${repo}/issues/${number}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: decisionComment(resolved.key, resolved.label, resolved.note, when) }),
      });
      url = c.html_url;
    }
    try {
      await gh(`/repos/${OWNER_LOGIN}/${repo}/issues/${number}/labels/${encodeURIComponent(NEEDS_LABEL)}`, { method: 'DELETE' });
    } catch (e) {
      if (!(e instanceof GitHubError && e.status === 404)) {
        return { id, status: 'failed', message: `Comment posted, but removing needs-jonto failed (${(e as Error).message}). Submit again to retry; it will not comment twice.`, url };
      }
    }
    return {
      id,
      status: 'recorded',
      message: priorDecision ? 'Earlier HQ comment found; removed needs-jonto.' : 'Comment posted; needs-jonto removed.',
      url,
    };
  } catch (e) {
    return { id, status: 'failed', message: (e as Error).message || 'GitHub request failed.' };
  }
}

/** Private repo holding one project-card issue per project. */
export const CARD_REPO = 'agent-dashboard';

export type RepoIssue = {
  number: number;
  title: string;
  url: string;
  body: string | null;
  labels: string[];
  assignees: string[];
  updatedAt: string;
};

type GhRepoIssue = GhIssue & { assignees?: { login?: string }[] };

/** Open issues (no pull requests), newest activity first. Null when the token cannot read the repo. */
export async function fetchRepoIssues(repo: string, query = ''): Promise<RepoIssue[] | null> {
  if (!REPO_RE.test(repo)) return null;
  const out: RepoIssue[] = [];
  try {
    for (let page = 1; page <= 10; page++) {
      const batch = await gh<GhRepoIssue[]>(
        `/repos/${OWNER_LOGIN}/${encodeURIComponent(repo)}/issues?state=open&sort=updated&per_page=100&page=${page}${query}`,
      );
      for (const i of batch) {
        if (i.pull_request) continue;
        out.push({
          number: i.number,
          title: i.title,
          url: i.html_url,
          body: i.body,
          labels: labelsOf(i),
          assignees: (i.assignees ?? []).flatMap((a) => (a.login ? [a.login] : [])),
          updatedAt: i.updated_at,
        });
      }
      if (batch.length < 100) break;
    }
  } catch (e) {
    if (e instanceof GitHubError && (e.status === 404 || e.status === 403)) return null;
    throw e;
  }
  return out;
}

/** Only cards written by the owner's account count. */
export function fetchCardIssues(): Promise<RepoIssue[] | null> {
  return fetchRepoIssues(CARD_REPO, `&labels=project-card&creator=${OWNER_LOGIN}`);
}
