import { cookies } from 'next/headers';
import { SESSION_COOKIE, oauthConfig } from '@/lib/hq/config';
import { fetchAsks } from '@/lib/hq/github';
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

function Gate({ message, signedIn }: { message?: string; signedIn?: boolean }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-xl font-semibold tracking-tight">HQ</h1>
      {message && <p className="text-sm text-zinc-400">{message}</p>}
      {signedIn ? (
        <form action="/api/hq/auth/logout" method="post">
          <button className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-900">Sign out</button>
        </form>
      ) : (
        <a
          href="/api/hq/auth/login"
          className="rounded-lg bg-zinc-100 px-5 py-3 text-sm font-medium text-zinc-950 hover:bg-white"
        >
          Sign in with GitHub
        </a>
      )}
    </main>
  );
}

export default async function HqPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const { auth } = await searchParams;
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value);

  // Fail closed: without full config, only the sign-in screen exists.
  if (!oauthConfig()) return <Gate message={AUTH_MESSAGES.unavailable} />;
  if (!user) return <Gate message={auth ? AUTH_MESSAGES[auth] : undefined} />;
  if (!isOwner(user)) return <Gate message={AUTH_MESSAGES.denied} signedIn />;

  let asks: Ask[] = [];
  let error: string | null = null;
  try {
    asks = await fetchAsks();
  } catch (e) {
    error = (e as Error).message || 'Could not load asks from GitHub.';
  }
  return <Inbox initialAsks={asks} loadError={error} login={user.login} />;
}
