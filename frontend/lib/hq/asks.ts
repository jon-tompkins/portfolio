import 'server-only';
import { HQ_LABEL } from './config';
import type { GhComment, GhIssue, HqGitHub } from './github';
import { parseAsk, type AskOption } from './parse';

export type Ask = {
  id: string; // "owner/name#123"
  source: 'github';
  repo: string;
  number: number;
  project: string;
  title: string;
  url: string;
  body: string;
  context: string;
  options: AskOption[];
  parsed: boolean;
  default?: string;
  unblocks?: string;
  updates: GhComment[];
  updatedAt: string;
};

export const askId = (repo: string, number: number) => `${repo}#${number}`;

/** "[Acme] Choose a name?" -> "Acme"; otherwise the repo name. */
export function projectOf(issue: Pick<GhIssue, 'repo' | 'title'>): string {
  return issue.title.match(/^\s*\[([^\]]{1,40})\]/)?.[1].trim() ?? issue.repo.split('/')[1];
}

const stripProject = (title: string) => title.replace(/^\s*\[[^\]]{1,40}\]\s*/, '');

// Bots sometimes say the decision context will be updated in comments.
const MENTIONS_UPDATES = /\b(?:updates?|details?|more)\b[^.\n]{0,40}\b(?:in|via|below in)\s+(?:the\s+)?comments?\b|\bsee\s+(?:the\s+)?(?:latest\s+)?comments?\b|\bwill\s+(?:post|comment|update)\b/i;

export async function loadAsks(gh: HqGitHub): Promise<Ask[]> {
  const issues = (await gh.searchAsks()).filter((i) => i.state === 'open' && i.labels.includes(HQ_LABEL));
  return Promise.all(
    issues.map(async (i) => {
      const p = parseAsk(i.body);
      let updates: GhComment[] = [];
      if (MENTIONS_UPDATES.test(i.body)) {
        updates = await gh.listComments(i.repo, i.number, 5).catch(() => []);
      }
      return {
        id: askId(i.repo, i.number),
        source: 'github' as const,
        repo: i.repo,
        number: i.number,
        project: projectOf(i),
        title: stripProject(i.title),
        url: i.url,
        body: i.body,
        context: p.context,
        options: p.options,
        parsed: p.parsed,
        default: p.default,
        unblocks: p.unblocks,
        updates,
        updatedAt: i.updatedAt,
      };
    }),
  );
}
