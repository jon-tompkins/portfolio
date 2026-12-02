// Project pages for /hq/p/[slug]. Read-only.
// This repo is public, so north stars, KPIs, owners and handles do NOT live here.
// They live in one issue per project in the private agent-dashboard repo, labeled
// project-card and titled "[card] <repo>". Edit the issue and the page changes.
import { CARD_REPO, fetchCardIssues, fetchRepoIssues, type RepoIssue } from './github';
import { OFFICE_ROOMS } from './office';

export type ProjectMeta = (typeof OFFICE_ROOMS)[number];

export function projectSlug(repo: string): string {
  return repo.toLowerCase();
}

export function findProject(slug: string): ProjectMeta | undefined {
  return OFFICE_ROOMS.find((room) => projectSlug(room.repo) === slug.toLowerCase());
}

export type Kpi = { name: string; now?: string; target?: string };
export type ProjectCard = {
  url: string;
  updatedAt: string;
  northStar?: string;
  owner?: string;
  live?: string;
  x?: string;
  status?: string;
  notes?: string;
  kpis: Kpi[];
};

const FIELDS: Record<string, 'northStar' | 'owner' | 'live' | 'x' | 'status' | 'notes' | 'kpis'> = {
  'north star': 'northStar',
  owner: 'owner',
  live: 'live',
  x: 'x',
  status: 'status',
  notes: 'notes',
  kpis: 'kpis',
};

/** Only plain https links are ever rendered as links. */
export function httpsUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** "@name" becomes a profile link. Anything else is shown as text. */
export function xProfile(value: string | undefined): string | undefined {
  const m = /^@([A-Za-z0-9_]{1,15})$/.exec((value ?? '').trim());
  return m ? `https://x.com/${m[1]}` : undefined;
}

/** KPI line: "- Name | now | target". "?" or an empty cell means not tracked. */
export function parseKpi(line: string): Kpi | null {
  const m = /^\s*[-*]\s+(.+)$/.exec(line);
  if (!m) return null;
  const [name, now, target] = m[1].split('|').map((part) => part.trim());
  if (!name) return null;
  const known = (v?: string) => (v && v !== '?' ? v : undefined);
  return { name, now: known(now), target: known(target) };
}

export function parseCard(body: string | null | undefined): Omit<ProjectCard, 'url' | 'updatedAt'> {
  const card: Omit<ProjectCard, 'url' | 'updatedAt'> = { kpis: [] };
  let field: (typeof FIELDS)[string] | null = null;
  const text: Record<string, string[]> = {};
  for (const line of (body ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) {
      field = FIELDS[h[1].toLowerCase()] ?? null;
      continue;
    }
    if (!field) continue;
    if (field === 'kpis') {
      const kpi = parseKpi(line);
      if (kpi) card.kpis.push(kpi);
    } else (text[field] ??= []).push(line);
  }
  for (const key of ['northStar', 'owner', 'live', 'x', 'status', 'notes'] as const) {
    const value = text[key]?.join('\n').trim();
    if (value) card[key] = value;
  }
  return card;
}

export type Holder = 'Jonto' | 'Grok QA' | 'Bob' | 'Benji' | 'Claude' | 'Unassigned' | string;

/** Who has the next move. Labels win; a GitHub assignee is the fallback. */
export function holderOf(labels: string[], assignees: string[] = []): Holder {
  const has = (name: string) => labels.some((label) => label.toLowerCase() === name);
  if (has('needs-jonto')) return 'Jonto';
  if (has('grok')) return 'Grok QA';
  if (has('bob')) return 'Bob';
  if (has('benji')) return 'Benji';
  if (has('claude')) return 'Claude';
  return assignees.length ? assignees.join(', ') : 'Unassigned';
}

/** null means the token could not read the cards. A missing key means no card yet. */
export async function fetchCards(): Promise<Map<string, ProjectCard> | null> {
  const issues = await fetchCardIssues();
  if (!issues) return null;
  const cards = new Map<string, ProjectCard>();
  for (const issue of issues) {
    const m = /^\[card\]\s+(\S+)\s*$/i.exec(issue.title);
    if (m) cards.set(projectSlug(m[1]), { ...parseCard(issue.body), url: issue.url, updatedAt: issue.updatedAt });
  }
  return cards;
}

export type ProjectView = {
  meta: ProjectMeta;
  cards: 'visible' | 'unknown';
  card: ProjectCard | null;
  /** null = this token cannot read the repo. Never shown as zero. */
  issues: RepoIssue[] | null;
};

export async function fetchProject(meta: ProjectMeta): Promise<ProjectView> {
  const [cards, issues] = await Promise.all([fetchCards(), fetchRepoIssues(meta.repo)]);
  return { meta, cards: cards ? 'visible' : 'unknown', card: cards?.get(projectSlug(meta.repo)) ?? null, issues };
}

export { CARD_REPO };
