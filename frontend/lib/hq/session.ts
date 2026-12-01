// Signed, httpOnly session cookie for /hq. Holds only the owner login and id.
// Password sign-in writes that pair; a GitHub OAuth callback, if used, still
// discards the access token after the check.
import { createHmac, timingSafeEqual } from 'crypto';
import { OWNER_ID, OWNER_LOGIN, SESSION_TTL_SECONDS, sessionSecret } from './config';

export type HqUser = { login: string; id: number };

function sign(body: string, key: string): string {
  return createHmac('sha256', key).update(body).digest('base64url');
}

export function signSession(user: HqUser): string | null {
  const key = sessionSecret();
  if (!key) return null;
  const body = Buffer.from(
    JSON.stringify({ login: user.login, id: user.id, exp: Date.now() + SESSION_TTL_SECONDS * 1000 }),
  ).toString('base64url');
  return `${body}.${sign(body, key)}`;
}

export function readSession(cookie: string | undefined): HqUser | null {
  const key = sessionSecret();
  if (!cookie || !key) return null;
  const [body, mac] = cookie.split('.');
  if (!body || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(body, key));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { login, id, exp } = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (typeof login !== 'string' || typeof id !== 'number' || typeof exp !== 'number' || exp <= Date.now()) return null;
    return { login, id };
  } catch {
    return null;
  }
}

export function isOwner(user: HqUser | null): user is HqUser {
  return Boolean(user && user.id === OWNER_ID && user.login.toLowerCase() === OWNER_LOGIN);
}
