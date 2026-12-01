import { AUTH_MESSAGES, type HqAccess } from '@/lib/hq/gate';

export function Gate({ message, signedIn, form }: { message?: string; signedIn?: boolean; form?: boolean }) {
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

export function GateFor({ access }: { access: Exclude<HqAccess, { status: 'owner' }> }) {
  if (access.status === 'unavailable') return <Gate message={AUTH_MESSAGES.unavailable} />;
  if (access.status === 'denied') return <Gate message={AUTH_MESSAGES.denied} signedIn />;
  return <Gate message={access.message} form />;
}
