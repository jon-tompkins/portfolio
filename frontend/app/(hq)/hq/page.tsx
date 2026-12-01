import { cookies } from 'next/headers';
import { loadAsks, type Ask } from '@/lib/hq/asks';
import { HQ_SESSION_COOKIE } from '@/lib/hq/config';
import { createGitHub, GitHubError } from '@/lib/hq/github';
import { isAuthorized, readHqSession } from '@/lib/hq/session';
import { Inbox } from './Inbox';

export const dynamic = 'force-dynamic';

const AUTH_MESSAGES: Record<string, string> = {
  denied: 'Not authorized.',
  error: 'Sign-in failed. Try again.',
  unavailable: 'Sign-in is not configured.',
};

function SignIn({ message }: { message?: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-xl font-semibold">Sign in</h1>
      {message && <p role="alert" className="text-sm text-zinc-400">{message}</p>}
      <a
        href="/api/hq/auth/login"
        className="rounded-lg bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white"
      >
        Continue with GitHub
      </a>
    </main>
  );
}

export default async function HqPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = readHqSession((await cookies()).get(HQ_SESSION_COOKIE)?.value);
  if (!isAuthorized(user)) {
    const auth = (await searchParams).auth;
    return <SignIn message={user ? AUTH_MESSAGES.denied : AUTH_MESSAGES[String(auth ?? '')]} />;
  }

  let asks: Ask[] = [];
  let error: string | undefined;
  try {
    asks = await loadAsks(createGitHub());
  } catch (e) {
    error = e instanceof GitHubError ? e.message : 'Could not load asks.';
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-32 pt-6 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">HQ inbox</h1>
          <p className="text-sm text-zinc-400">
            {error ? 'Could not load asks.' : `${asks.length} open ${asks.length === 1 ? 'ask' : 'asks'}`}
          </p>
        </div>
        <form action="/api/hq/auth/logout" method="post">
          <button className="text-sm text-zinc-400 underline hover:text-zinc-200">Sign out</button>
        </form>
      </header>
      {error ? (
        <p role="alert" className="rounded-lg border border-red-500/40 p-4 text-sm text-red-300">{error}</p>
      ) : (
        <Inbox asks={asks} />
      )}
    </main>
  );
}
