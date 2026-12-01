import type { NextRequest } from 'next/server';
import { createGitHub, GitHubError } from '@/lib/hq/github';
import { hqJson, isSameOrigin, requireHqUser } from '@/lib/hq/http';
import { submitAnswer, type AnswerResult } from '@/lib/hq/submit';
import { parseAnswers } from '@/lib/hq/validate';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const user = requireHqUser(req);
  if (user instanceof Response) return user;
  if (!isSameOrigin(req)) return hqJson({ error: 'forbidden' }, 403);

  const answers = parseAnswers(await req.json().catch(() => null));
  if (!answers) return hqJson({ error: 'invalid request' }, 400);

  let gh;
  try {
    gh = createGitHub();
  } catch (e) {
    return hqJson({ error: e instanceof GitHubError ? e.message : 'GitHub not configured' }, 503);
  }
  // One at a time: keeps comment order sane and stays under secondary rate limits.
  const results: AnswerResult[] = [];
  for (const a of answers) results.push(await submitAnswer(gh, a));
  return hqJson({ results });
}
