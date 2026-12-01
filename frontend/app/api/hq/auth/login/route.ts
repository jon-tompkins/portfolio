import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import { NO_STORE_HEADERS, OAUTH_COOKIE, oauthConfig } from '@/lib/hq/config';

export const dynamic = 'force-dynamic';

// GitHub OAuth (identity only: no scopes requested, so the token can only read
// public profile data). State + PKCE live in a short-lived httpOnly cookie.
export function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const cfg = oauthConfig();
  if (!cfg) return NextResponse.redirect(`${origin}/hq?auth=unavailable`, { headers: NO_STORE_HEADERS });

  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(16).toString('base64url');

  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: `${origin}/api/hq/auth/callback`,
    scope: '',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    allow_signup: 'false',
  }).toString();

  const res = NextResponse.redirect(url, { headers: NO_STORE_HEADERS });
  res.cookies.set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 600,
    path: '/api/hq/auth',
  });
  return res;
}
