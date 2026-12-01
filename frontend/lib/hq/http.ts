import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { HQ_PRIVATE_HEADERS, HQ_SESSION_COOKIE } from './config';
import { isAuthorized, readHqSession, type HqUser } from './session';

export function hqJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: HQ_PRIVATE_HEADERS });
}

/** The allowed, signed-in user, or a 401 that reveals nothing about any ask. */
export function requireHqUser(req: NextRequest): HqUser | NextResponse {
  const user = readHqSession(req.cookies.get(HQ_SESSION_COOKIE)?.value);
  return isAuthorized(user) ? user : hqJson({ error: 'unauthorized' }, 401);
}

/** Blocks cross-site form/fetch posts that ride on the session cookie. */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (origin) return origin === req.nextUrl.origin;
  return req.headers.get('sec-fetch-site') === 'same-origin';
}
