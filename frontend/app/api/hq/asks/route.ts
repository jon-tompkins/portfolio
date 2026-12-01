import { NextRequest } from 'next/server';
import { fetchAsks } from '@/lib/hq/github';
import { UNAUTHORIZED, isOwnerRequest, json } from '@/lib/hq/guard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isOwnerRequest(req)) return json(UNAUTHORIZED, 401);
  try {
    return json({ asks: await fetchAsks() });
  } catch (e) {
    return json({ error: (e as Error).message || 'GitHub request failed' }, 502);
  }
}
