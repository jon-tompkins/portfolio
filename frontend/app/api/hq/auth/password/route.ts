import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE_HEADERS, SESSION_COOKIE, SESSION_TTL_SECONDS } from '@/lib/hq/config';
import { sameOrigin } from '@/lib/hq/guard';
import { signInWithPassword } from '@/lib/hq/password';
import { clearTries, clientKey, takeTry } from '@/lib/hq/throttle';

export const dynamic = 'force-dynamic';

// Slows guesses, on top of the per-address limit in lib/hq/throttle.ts.
const FAIL_DELAY_MS = 600;
const MAX_BODY_BYTES = 8_000;

function redirect(origin: string, why: 'ok' | 'denied' | 'error' | 'unavailable' | 'slow', session?: string) {
  const res = NextResponse.redirect(`${origin}/hq${why === 'ok' ? '' : `?auth=${why}`}`, {
    status: 303,
    headers: NO_STORE_HEADERS,
  });
  if (session) {
    res.cookies.set(SESSION_COOKIE, session, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: SESSION_TTL_SECONDS,
      path: '/',
    });
  }
  return res;
}

export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  if (!sameOrigin(req)) return redirect(origin, 'error');

  const who = clientKey(req.headers.get('x-real-ip'), req.headers.get('x-forwarded-for'));
  if (!takeTry(who)) return redirect(origin, 'slow');

  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > MAX_BODY_BYTES) {
    await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    return redirect(origin, 'denied');
  }

  let attempt: unknown = null;
  try {
    attempt = (await req.formData()).get('password');
  } catch {
    attempt = null;
  }

  const result = signInWithPassword(attempt);
  if (!result.ok) {
    if (result.reason === 'denied') await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    return redirect(origin, result.reason);
  }
  clearTries(who);
  return redirect(origin, 'ok', result.session);
}
