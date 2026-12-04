// Live office counts from HQ_GITHUB_TOKEN. Read-only.
// Back for QA = open issue labeled grok.
// In progress = labeled in-progress and not grok.
// Queued = labeled claude, or labeled bob and not waiting on needs-jonto, and neither of the above.
// So an ask Bob filed becomes Bob's queued work once HQ removes needs-jonto.
// bob is only counted in the repos listed below; older repos use that label for unrelated backlogs.
// A repo the token cannot read is unknown (null), never zero.
import { OWNER_LOGIN } from './config';
import { etStamp, readRepoAccess, searchOpenIssues, type OfficeSearchIssue } from './github';

export const TRACKED_LABELS = ['needs-jonto', 'claude', 'bob', 'in-progress', 'grok'] as const;
export type TrackedLabel = (typeof TRACKED_LABELS)[number];

export const OFFICE_ROOMS = [
  { id: 'sd', no: '01', name: 'StayDirect', repo: 'staydirect' },
  { id: 'mj', no: '02', name: 'MyJunto', repo: 'junto' },
  { id: 'yt', no: '03', name: 'yTokenize', repo: 'yTokenize' },
  { id: 'box', no: '04', name: 'Back of the Box', repo: 'gb-tearaway' },
  { id: 'tr', no: '05', name: 'Trancher', repo: 'trancher' },
  { id: 'gu', no: '06', name: 'Ground Up', repo: 'ground-up' },
] as const;

export type RoomId = (typeof OFFICE_ROOMS)[number]['id'];

/** Always probed. A 404/403 here is unknown, even when the repo has no public issues. */
export const EXTRA_REPOS = ['portfolio', 'lobber', 'agent-dashboard'] as const;

const PROBED_REPOS = [...OFFICE_ROOMS.map((room) => room.repo), ...EXTRA_REPOS];
const TRACKED = new Set<string>(TRACKED_LABELS);

export type OfficeIssue = {
  repo: string;
  number: number;
  title: string;
  url: string;
  labels: TrackedLabel[];
};

/** null means unknown. Never coerce null to 0. */
export type Count = number | null;

export type OfficeRoom = {
  id: RoomId;
  no: string;
  name: string;
  repo: string;
  access: 'visible' | 'unknown';
  needs: Count;
  queued: Count;
  wip: Count;
  back: Count;
  needsIssues: OfficeIssue[];
  queuedIssues: OfficeIssue[];
  wipIssues: OfficeIssue[];
  backIssues: OfficeIssue[];
  health: 'green' | 'amber' | 'unknown';
  state: string;
};

export type ExtraRepo = {
  repo: string;
  access: 'visible' | 'unknown';
  needs: Count;
  queued: Count;
  wip: Count;
  back: Count;
  needsIssues: OfficeIssue[];
  queuedIssues: OfficeIssue[];
  wipIssues: OfficeIssue[];
  backIssues: OfficeIssue[];
};

export type OfficeSnapshot = {
  fetchedAt: string;
  /** False when GitHub search reported incomplete_results. Counts are then null, not zero. */
  countsReliable: boolean;
  rooms: Record<RoomId, OfficeRoom>;
  extras: ExtraRepo[];
  totals: { needs: Count; queued: Count; wip: Count; back: Count };
  unseenRepos: string[];
};

function isTracked(label: string): label is TrackedLabel {
  return TRACKED.has(label);
}

export function canonicalRepo(name: string): string {
  return PROBED_REPOS.find((repo) => repo.toLowerCase() === name.toLowerCase()) ?? name;
}

/** Drops pull requests. Unions labels when the same issue is returned for more than one label. */
export function mergeSearchIssues(items: OfficeSearchIssue[]): OfficeIssue[] {
  const merged = new Map<string, OfficeIssue>();
  for (const item of items) {
    if (item.pullRequest || !item.repo || !item.number) continue;
    const labels = [...new Set(item.labels.map((label) => label.toLowerCase()).filter(isTracked))];
    if (!labels.length) continue;
    const repo = canonicalRepo(item.repo);
    const key = `${repo.toLowerCase()}#${item.number}`;
    const prev = merged.get(key);
    if (!prev) {
      merged.set(key, { repo, number: item.number, title: item.title, url: item.url, labels });
    } else {
      prev.labels = [...new Set([...prev.labels, ...labels])];
      if (item.title && !prev.title) prev.title = item.title;
      if (item.url && !prev.url) prev.url = item.url;
    }
  }
  return [...merged.values()].sort((a, b) => a.repo.localeCompare(b.repo) || a.number - b.number);
}

type Bucket = {
  needs: number;
  queued: number;
  wip: number;
  back: number;
  needsIssues: OfficeIssue[];
  queuedIssues: OfficeIssue[];
  wipIssues: OfficeIssue[];
  backIssues: OfficeIssue[];
};

function emptyBucket(): Bucket {
  return { needs: 0, queued: 0, wip: 0, back: 0, needsIssues: [], queuedIssues: [], wipIssues: [], backIssues: [] };
}

function addIssue(bucket: Bucket, issue: OfficeIssue) {
  const labels = new Set(issue.labels);
  if (labels.has('needs-jonto')) {
    bucket.needs += 1;
    bucket.needsIssues.push(issue);
  }
  if (labels.has('grok')) {
    bucket.back += 1;
    bucket.backIssues.push(issue);
  } else if (labels.has('in-progress')) {
    bucket.wip += 1;
    bucket.wipIssues.push(issue);
  } else if (labels.has('claude') || (labels.has('bob') && !labels.has('needs-jonto'))) {
    bucket.queued += 1;
    bucket.queuedIssues.push(issue);
  }
}

function sumCounts(values: Count[]): Count {
  if (values.some((value) => value === null)) return null;
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function asRoom(
  meta: (typeof OFFICE_ROOMS)[number],
  access: 'visible' | 'unknown',
  bucket: Bucket,
  countsReliable: boolean,
): OfficeRoom {
  const known = countsReliable && access === 'visible';
  const needs = known ? bucket.needs : null;
  let health: OfficeRoom['health'] = 'unknown';
  let state = access === 'unknown' ? 'GitHub unseen' : 'GitHub counts unknown';
  if (known) {
    if ((needs ?? 0) > 0) {
      health = 'amber';
      state = 'Waiting on you';
    } else {
      health = 'green';
      state = 'Active';
    }
  }
  return {
    id: meta.id,
    no: meta.no,
    name: meta.name,
    repo: meta.repo,
    access: known ? 'visible' : access,
    needs,
    queued: known ? bucket.queued : null,
    wip: known ? bucket.wip : null,
    back: known ? bucket.back : null,
    needsIssues: known ? bucket.needsIssues : [],
    queuedIssues: known ? bucket.queuedIssues : [],
    wipIssues: known ? bucket.wipIssues : [],
    backIssues: known ? bucket.backIssues : [],
    health,
    state,
  };
}

function asExtra(repo: string, access: 'visible' | 'unknown', bucket: Bucket, countsReliable: boolean): ExtraRepo {
  const known = countsReliable && access === 'visible';
  return {
    repo,
    access,
    needs: known ? bucket.needs : null,
    queued: known ? bucket.queued : null,
    wip: known ? bucket.wip : null,
    back: known ? bucket.back : null,
    needsIssues: known ? bucket.needsIssues : [],
    queuedIssues: known ? bucket.queuedIssues : [],
    wipIssues: known ? bucket.wipIssues : [],
    backIssues: known ? bucket.backIssues : [],
  };
}

export function classifyOfficeIssues(
  issues: OfficeIssue[],
  access: Record<string, 'visible' | 'unknown'>,
  options?: { countsReliable?: boolean },
): OfficeSnapshot {
  const countsReliable = options?.countsReliable !== false;
  const seen: Record<string, 'visible' | 'unknown'> = { ...access };
  const buckets = new Map<string, Bucket>();
  for (const issue of issues) {
    const repo = canonicalRepo(issue.repo);
    const bucket = buckets.get(repo) ?? emptyBucket();
    addIssue(bucket, issue);
    buckets.set(repo, bucket);
    // An issue in the search response means the token can see that repo.
    seen[repo] = 'visible';
  }

  const rooms = {} as Record<RoomId, OfficeRoom>;
  for (const meta of OFFICE_ROOMS) {
    const status = seen[meta.repo] === 'visible' ? 'visible' : 'unknown';
    rooms[meta.id] = asRoom(meta, status, buckets.get(meta.repo) ?? emptyBucket(), countsReliable);
  }

  const extraNames = new Set<string>(EXTRA_REPOS);
  for (const repo of buckets.keys()) {
    if (!OFFICE_ROOMS.some((room) => room.repo.toLowerCase() === repo.toLowerCase())) extraNames.add(repo);
  }
  const extras = [...extraNames]
    .sort((a, b) => {
      const ai = PROBED_REPOS.indexOf(a as (typeof PROBED_REPOS)[number]);
      const bi = PROBED_REPOS.indexOf(b as (typeof PROBED_REPOS)[number]);
      if (ai !== -1 || bi !== -1) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      return a.localeCompare(b);
    })
    .map((repo) => {
      const status = seen[repo] === 'visible' ? 'visible' : 'unknown';
      return asExtra(repo, status, buckets.get(repo) ?? emptyBucket(), countsReliable);
    });

  const parts = [...OFFICE_ROOMS.map((room) => rooms[room.id]), ...extras];
  const unseenRepos = parts.filter((part) => part.access === 'unknown').map((part) => part.repo);
  return {
    fetchedAt: '',
    countsReliable,
    rooms,
    extras,
    totals: {
      needs: sumCounts(parts.map((part) => part.needs)),
      queued: sumCounts(parts.map((part) => part.queued)),
      wip: sumCounts(parts.map((part) => part.wip)),
      back: sumCounts(parts.map((part) => part.back)),
    },
    unseenRepos,
  };
}

/** One search for every tracked label ("label:a,b" is OR). Search is limited to 30 calls a minute. */
export const OFFICE_QUERY = `is:open is:issue label:${TRACKED_LABELS.join(',')} user:${OWNER_LOGIN}`;

/** Open issues with a tracked label across jon-tompkins, plus a visibility probe per known repo. */
export async function fetchOfficeSnapshot(now = new Date()): Promise<OfficeSnapshot> {
  const [probes, search] = await Promise.all([
    Promise.all(PROBED_REPOS.map(async (repo) => [repo, await readRepoAccess(repo)] as const)),
    searchOpenIssues(OFFICE_QUERY),
  ]);
  const access: Record<string, 'visible' | 'unknown'> = {};
  for (const [repo, status] of probes) access[repo] = status;
  const probed = new Set<string>(PROBED_REPOS);
  // bob only means "Bob's queue" in the repos listed above. Elsewhere it is an old backlog label.
  const issues = mergeSearchIssues(
    search.issues.map((issue) =>
      probed.has(canonicalRepo(issue.repo)) ? issue : { ...issue, labels: issue.labels.filter((label) => label !== 'bob') },
    ),
  );
  const snapshot = classifyOfficeIssues(issues, access, { countsReliable: !search.incomplete });
  snapshot.fetchedAt = etStamp(now);
  return snapshot;
}
