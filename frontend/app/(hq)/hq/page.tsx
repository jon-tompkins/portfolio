import { cookies } from 'next/headers';
import { SESSION_COOKIE, passwordGateReady } from '@/lib/hq/config';
import { fetchAsks } from '@/lib/hq/github';
import { ownerFromCookie } from '@/lib/hq/password';
import { isOwner, readSession } from '@/lib/hq/session';
import type { Ask } from '@/lib/hq/types';
import Inbox from './Inbox';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const AUTH_MESSAGES: Record<string, string> = {
  denied: 'Not authorized.',
  error: 'Sign-in failed. Try again.',
  unavailable: 'Sign-in is not available.',
};

function Gate({ message, signedIn, form }: { message?: string; signedIn?: boolean; form?: boolean }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-xl font-semibold tracking-tight">HQ</h1>
      {message && <p className="text-sm text-zinc-400">{message}</p>}
      {signedIn ? (
        <form action="/api/hq/auth/logout" method="post">
          <button className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-900">Sign out</button>
        </form>
      ) : form ? (
        <form action="/api/hq/auth/password" method="post" className="flex w-full flex-col gap-3 text-left">
          <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={1024}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none focus:border-zinc-400"
            />
          </label>
          <button type="submit" className="rounded-lg bg-zinc-100 px-5 py-3 text-sm font-medium text-zinc-950 hover:bg-white">
            Continue
          </button>
        </form>
      ) : null}
    </main>
  );
}

export default async function HqPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const { auth } = await searchParams;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;

  // Fail closed: no password or no usable session secret => no form that can succeed, and no asks.
  if (!passwordGateReady()) return <Gate message={AUTH_MESSAGES.unavailable} />;

  const user = readSession(cookie);
  if (!isOwner(user)) {
    if (user) return <Gate message={AUTH_MESSAGES.denied} signedIn />;
    // "unavailable" is only for a shut gate. A leftover OAuth redirect must not hide the password form.
    const known = auth && auth !== 'unavailable' && Object.prototype.hasOwnProperty.call(AUTH_MESSAGES, auth) ? AUTH_MESSAGES[auth] : undefined;
    return <Gate message={known} form />;
  }
  if (!ownerFromCookie(cookie)) return <Gate message={AUTH_MESSAGES.unavailable} />;

  let asks: Ask[] = [];
  let error: string | null = null;
  try {
    asks = await fetchAsks();
  } catch (e) {
    error = (e as Error).message || 'Could not load asks from GitHub.';
  }
  return <Inbox initialAsks={asks} loadError={error} login={user.login} />;
}
