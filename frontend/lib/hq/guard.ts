// Request guards shared by the /api/hq route handlers.
import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE_HEADERS, SESSION_COOKIE } from './config';
import { isOwner, readSession } from './session';

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/** True only for a valid jon-tompkins session. Everyone else gets the same 401. */
export function isOwnerRequest(req: NextRequest): boolean {
  return isOwner(readSession(req.cookies.get(SESSION_COOKIE)?.value));
}

/** Rejects cross-site POSTs (the session cookie is SameSite=Lax; this is belt and braces). */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin || origin !== req.nextUrl.origin) return false;
  const site = req.headers.get('sec-fetch-site');
  return !site || site === 'same-origin';
}

export const UNAUTHORIZED = { error: 'unauthorized' } as const;
