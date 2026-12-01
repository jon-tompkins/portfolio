import 'server-only';
import { HQ_LABEL, HQ_SEARCH_QUERY } from './config';

// Server-only GitHub REST client for /hq. Uses HQ_GITHUB_TOKEN (fine-grained
// token or GitHub App installation token with Issues read/write on the repos
// that file `needs-jonto` asks). The token never reaches the browser.

export type GhIssue = {
  repo: string; // "owner/name"
  number: number;
  title: string;
  body: string;
  url: string;
  state: 'open' | 'closed';
  labels: string[];
  updatedAt: string;
};

export type GhComment = { id: number; body: string; author: string; createdAt: string; url: string };

export interface HqGitHub {
  searchAsks(): Promise<GhIssue[]>;
  getIssue(repo: string, number: number): Promise<GhIssue>;
  listComments(repo: string, number: number, last?: number): Promise<GhComment[]>;
  addComment(repo: string, number: number, body: string): Promise<GhComment>;
  /** Removes only the needs-jonto label. Returns false if it was already gone. */
  removeAskLabel(repo: string, number: number): Promise<boolean>;
}

export class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const API = 'https://api.github.com';
const REPO_RE = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

export function assertRepo(repo: string) {
  if (!REPO_RE.test(repo)) throw new GitHubError(400, 'bad repo');
}

type RawIssue = {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  state: 'open' | 'closed';
  labels: (string | { name?: string })[];
  updated_at: string;
  repository_url: string;
};

const toIssue = (i: RawIssue): GhIssue => ({
  repo: i.repository_url.replace(`${API}/repos/`, ''),
  number: i.number,
  title: i.title,
  body: i.body ?? '',
  url: i.html_url,
  state: i.state,
  labels: i.labels.map((l) => (typeof l === 'string' ? l : l.name ?? '')).filter(Boolean),
  updatedAt: i.updated_at,
});

export function createGitHub(token = process.env.HQ_GITHUB_TOKEN, fetchImpl: typeof fetch = fetch): HqGitHub {
  if (!token) throw new GitHubError(503, 'HQ_GITHUB_TOKEN is not set');
  const call = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await fetchImpl(`${API}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'jonto-hq',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!res.ok) throw new GitHubError(res.status, `GitHub ${res.status} on ${init.method ?? 'GET'} ${path.split('?')[0]}`);
    return (res.status === 204 ? undefined : await res.json()) as T;
  };

  return {
    async searchAsks() {
      const out: GhIssue[] = [];
      for (let page = 1; page <= 5; page++) {
        const q = new URLSearchParams({ q: HQ_SEARCH_QUERY, per_page: '100', page: String(page), sort: 'created', order: 'asc' });
        const r = await call<{ items: RawIssue[] }>(`/search/issues?${q}`);
        out.push(...r.items.map(toIssue));
        if (r.items.length < 100) break;
      }
      return out;
    },
    async getIssue(repo, number) {
      assertRepo(repo);
      return toIssue(await call<RawIssue>(`/repos/${repo}/issues/${number}`));
    },
    async listComments(repo, number, last = 30) {
      assertRepo(repo);
      // Newest first is not supported here; read the last page instead.
      const head = await fetchImpl(`${API}/repos/${repo}/issues/${number}/comments?per_page=100`, {
        method: 'HEAD',
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'jonto-hq' },
      }).catch(() => null);
      const lastPage = head?.headers.get('link')?.match(/[?&]page=(\d+)>; rel="last"/)?.[1] ?? '1';
      const raw = await call<{ id: number; body: string | null; user: { login: string } | null; created_at: string; html_url: string }[]>(
        `/repos/${repo}/issues/${number}/comments?per_page=100&page=${lastPage}`,
      );
      return raw
        .map((c) => ({ id: c.id, body: c.body ?? '', author: c.user?.login ?? '', createdAt: c.created_at, url: c.html_url }))
        .slice(-last);
    },
    async addComment(repo, number, body) {
      assertRepo(repo);
      const c = await call<{ id: number; body: string; user: { login: string }; created_at: string; html_url: string }>(
        `/repos/${repo}/issues/${number}/comments`,
        { method: 'POST', body: JSON.stringify({ body }) },
      );
      return { id: c.id, body: c.body, author: c.user.login, createdAt: c.created_at, url: c.html_url };
    },
    async removeAskLabel(repo, number) {
      assertRepo(repo);
      try {
        await call(`/repos/${repo}/issues/${number}/labels/${encodeURIComponent(HQ_LABEL)}`, { method: 'DELETE' });
        return true;
      } catch (e) {
        if (e instanceof GitHubError && e.status === 404) return false;
        throw e;
      }
    },
  };
}
