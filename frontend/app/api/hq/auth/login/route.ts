import { NextResponse, type NextRequest } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import { HQ_PRIVATE_HEADERS, HQ_STATE_COOKIE } from '@/lib/hq/config';

export const dynamic = 'force-dynamic';

// Sign in with GitHub. No scopes: identity only (login + id). The OAuth
// access token is used once in the callback and then discarded.
export function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const clientId = process.env.HQ_GITHUB_CLIENT_ID;
  if (!clientId || !process.env.HQ_GITHUB_CLIENT_SECRET || !process.env.HQ_SESSION_SECRET) {
    return NextResponse.redirect(`${origin}/hq?auth=unavailable`, { headers: HQ_PRIVATE_HEADERS });
  }
  const verifier = randomBytes(48).toString('base64url');
  const state = randomBytes(16).toString('base64url');
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/api/hq/auth/callback`,
    scope: '',
    state,
    allow_signup: 'false',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString();
  const res = NextResponse.redirect(url, { headers: HQ_PRIVATE_HEADERS });
  res.cookies.set(HQ_STATE_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 600,
    path: '/api/hq/auth',
  });
  return res;
}
