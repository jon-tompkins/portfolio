// Request guards shared by the /api/hq route handlers.
import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE_HEADERS, SESSION_COOKIE } from './config';
import { requestIsSameOrigin } from './origin';
import { ownerFromCookie } from './password';

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/** True only for a valid jon-tompkins session while the password gate is configured. */
export function isOwnerRequest(req: NextRequest): boolean {
  return Boolean(ownerFromCookie(req.cookies.get(SESSION_COOKIE)?.value));
}

/** Rejects cross-site POSTs (the session cookie is SameSite=Lax; this is belt and braces). */
export function sameOrigin(req: NextRequest): boolean {
  return requestIsSameOrigin(req.headers.get('origin'), req.headers.get('sec-fetch-site'), req.nextUrl.origin);
}

export const UNAUTHORIZED = { error: 'unauthorized' } as const;
