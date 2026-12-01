import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/lib/hq/config';
import { hqAccess } from '@/lib/hq/gate';
import { fetchAsks } from '@/lib/hq/github';
import type { Ask } from '@/lib/hq/types';
import { GateFor } from './Gate';
import Inbox from './Inbox';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HqPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const { auth } = await searchParams;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  const access = hqAccess(cookie, auth);
  // Fail closed: no password or no usable session secret => no form that can succeed, and no asks.
  if (access.status !== 'owner') return <GateFor access={access} />;

  let asks: Ask[] = [];
  let error: string | null = null;
  try {
    asks = await fetchAsks();
  } catch (e) {
    error = (e as Error).message || 'Could not load asks from GitHub.';
  }
  return <Inbox initialAsks={asks} loadError={error} login={access.login} />;
}
