import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE_HEADERS, OAUTH_COOKIE, SESSION_COOKIE, SESSION_TTL_SECONDS, oauthConfig } from '@/lib/hq/config';
import { isOwner, signSession } from '@/lib/hq/session';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const done = (why: 'ok' | 'denied' | 'error' | 'unavailable', session?: string) => {
    const r = NextResponse.redirect(`${origin}/hq${why === 'ok' ? '' : `?auth=${why}`}`, { headers: NO_STORE_HEADERS });
    r.cookies.delete({ name: OAUTH_COOKIE, path: '/api/hq/auth' });
    if (session) {
      r.cookies.set(SESSION_COOKIE, session, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: SESSION_TTL_SECONDS, path: '/' });
    }
    return r;
  };

  const cfg = oauthConfig();
  if (!cfg) return done('unavailable');
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const [savedState, verifier] = (req.cookies.get(OAUTH_COOKIE)?.value || '').split('.');
  if (!code || !state || !savedState || state !== savedState || !verifier) return done('error');

  const tok = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    cache: 'no-store',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code,
      redirect_uri: `${origin}/api/hq/auth/callback`,
      code_verifier: verifier,
    }),
  });
  if (!tok.ok) return done('error');
  const { access_token } = (await tok.json()) as { access_token?: string };
  if (!access_token) return done('error');

  const me = await fetch('https://api.github.com/user', {
    cache: 'no-store',
    headers: { Authorization: `Bearer ${access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'jonto-hq-inbox' },
  });
  if (!me.ok) return done('error');
  const { login, id } = (await me.json()) as { login?: string; id?: number };
  // The user token is discarded here. Only login + id go into the signed cookie,
  // and only for the owner. Anyone else gets a generic "not authorized".
  const user = typeof login === 'string' && typeof id === 'number' ? { login, id } : null;
  if (!user || !isOwner(user)) return done('denied');
  const session = signSession(user);
  return session ? done('ok', session) : done('unavailable');
}
