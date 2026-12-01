import { createHmac, timingSafeEqual } from 'crypto';
import { HQ_SESSION_MAX_AGE, isAllowedLogin } from './config';

export type HqUser = { login: string; id: number };

// HMAC-signed cookie holding only the GitHub login and numeric id. No tokens.
// HQ_SESSION_SECRET is required: with no secret, nobody can sign in.
function key(): string | null {
  const k = process.env.HQ_SESSION_SECRET;
  return k && k.length >= 32 ? k : null;
}

const mac = (k: string, v: string) => createHmac('sha256', k).update(v).digest('base64url');

export function signHqSession(user: HqUser, now = Date.now()): string {
  const k = key();
  if (!k) throw new Error('HQ_SESSION_SECRET is not set (32+ chars)');
  const body = Buffer.from(
    JSON.stringify({ l: user.login, i: user.id, exp: now + HQ_SESSION_MAX_AGE * 1000 }),
  ).toString('base64url');
  return `${body}.${mac(k, body)}`;
}

/** Returns the signed-in user, or null for a missing, forged or expired cookie. */
export function readHqSession(cookie: string | undefined | null, now = Date.now()): HqUser | null {
  const k = key();
  if (!cookie || !k) return null;
  const [body, sig] = cookie.split('.');
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(k, body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { l, i, exp } = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (typeof l !== 'string' || typeof i !== 'number' || typeof exp !== 'number' || exp <= now) return null;
    return { login: l, id: i };
  } catch {
    return null;
  }
}

/** True only for a valid session belonging to the allowed account. */
export function isAuthorized(user: HqUser | null): user is HqUser {
  return !!user && isAllowedLogin(user.login);
}
