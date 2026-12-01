// Server-only password check for /hq. The password is never returned, logged, or sent to the client.
import { createHash, timingSafeEqual } from 'crypto';
import { OWNER_ID, OWNER_LOGIN, hqPassword, passwordGateReady, sessionSecret } from './config';
import { isOwner, readSession, signSession, type HqUser } from './session';

const OWNER: HqUser = { login: OWNER_LOGIN, id: OWNER_ID };
const MAX_PASSWORD_CHARS = 1024;

/** sha256 both sides so timingSafeEqual always compares equal-length digests. */
export function passwordMatches(attempt: string, expected: string): boolean {
  const a = createHash('sha256').update(attempt, 'utf8').digest();
  const b = createHash('sha256').update(expected, 'utf8').digest();
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Owner session, or null when the gate is shut or the cookie is not the owner. */
export function ownerFromCookie(cookie: string | undefined): HqUser | null {
  if (!passwordGateReady()) return null;
  const user = readSession(cookie);
  return isOwner(user) ? user : null;
}

export type PasswordSignIn = { ok: true; session: string } | { ok: false; reason: 'unavailable' | 'denied' };

/**
 * Correct password => signed owner session. Wrong, empty, or oversized => denied, no cookie.
 * Missing password or a session secret under 32 chars => unavailable, no cookie.
 */
export function signInWithPassword(attempt: unknown): PasswordSignIn {
  const expected = hqPassword();
  if (!expected || !sessionSecret()) return { ok: false, reason: 'unavailable' };
  if (typeof attempt !== 'string' || attempt.length > MAX_PASSWORD_CHARS || !passwordMatches(attempt, expected)) {
    return { ok: false, reason: 'denied' };
  }
  const session = signSession(OWNER);
  if (!session || !ownerFromCookie(session)) return { ok: false, reason: 'unavailable' };
  return { ok: true, session };
}
