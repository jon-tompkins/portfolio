import { NextResponse, type NextRequest } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { HQ_PRIVATE_HEADERS, HQ_SESSION_COOKIE, HQ_SESSION_MAX_AGE, HQ_STATE_COOKIE, isAllowedLogin } from '@/lib/hq/config';
import { signHqSession } from '@/lib/hq/session';

export const dynamic = 'force-dynamic';

const eq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const done = (auth: 'ok' | 'denied' | 'error', session?: string) => {
    const r = NextResponse.redirect(`${origin}/hq${auth === 'ok' ? '' : `?auth=${auth}`}`, { headers: HQ_PRIVATE_HEADERS });
    r.cookies.delete({ name: HQ_STATE_COOKIE, path: '/api/hq/auth' });
    if (session) {
      r.cookies.set(HQ_SESSION_COOKIE, session, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: HQ_SESSION_MAX_AGE, path: '/' });
    }
    return r;
  };

  const clientId = process.env.HQ_GITHUB_CLIENT_ID;
  const secret = process.env.HQ_GITHUB_CLIENT_SECRET;
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const [savedState, verifier] = (req.cookies.get(HQ_STATE_COOKIE)?.value ?? '').split('.');
  if (!clientId || !secret || !code || !state || !savedState || !verifier || !eq(state, savedState)) return done('error');

  try {
    const tok = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: secret,
        code,
        redirect_uri: `${origin}/api/hq/auth/callback`,
        code_verifier: verifier,
      }),
    });
    const { access_token } = (await tok.json()) as { access_token?: string };
    if (!tok.ok || !access_token) return done('error');

    const me = await fetch('https://api.github.com/user', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'jonto-hq' },
    });
    if (!me.ok) return done('error');
    const { login, id } = (await me.json()) as { login?: string; id?: number };
    // Anyone but the allowed account gets a generic denial and no session.
    if (!login || typeof id !== 'number' || !isAllowedLogin(login)) return done('denied');
    return done('ok', signHqSession({ login, id }));
  } catch {
    return done('error');
  }
}
