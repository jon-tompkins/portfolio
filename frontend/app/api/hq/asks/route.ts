import type { NextRequest } from 'next/server';
import { loadAsks } from '@/lib/hq/asks';
import { createGitHub, GitHubError } from '@/lib/hq/github';
import { hqJson, requireHqUser } from '@/lib/hq/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = requireHqUser(req);
  if (user instanceof Response) return user;
  try {
    return hqJson({ asks: await loadAsks(createGitHub()) });
  } catch (e) {
    return hqJson({ error: e instanceof GitHubError ? e.message : 'Could not load asks' }, 502);
  }
}
