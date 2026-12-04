// Server-only HQ configuration. Every value comes from Vercel env.
// Never import this file from a client component.
import { createHmac } from 'crypto';

/** The only GitHub account allowed into /hq (login and numeric id must both match). */
export const OWNER_LOGIN = 'jon-tompkins';
export const OWNER_ID = 22307521;

export const SESSION_COOKIE = 'hq_session';
export const OAUTH_COOKIE = 'hq_oauth';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export const NEEDS_LABEL = 'needs-jonto';
export const ASK_QUERY = `is:open is:issue label:${NEEDS_LABEL} user:${OWNER_LOGIN}`;

/** Optional GitHub OAuth. Not required for /hq; the password gate does not read these. */
export function oauthConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.HQ_GITHUB_CLIENT_ID;
  const clientSecret = process.env.HQ_GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret || !sessionSecret()) return null;
  return { clientId, clientSecret };
}

/** Session signing key. Missing or short => sign-in is disabled (fail closed). */
export function sessionSecret(): string | null {
  const s = process.env.HQ_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

/**
 * Key that signs the session cookie. It is derived from the secret and the password,
 * so changing HQ_PASSWORD signs out every existing session.
 */
export function sessionKey(): string | null {
  const secret = sessionSecret();
  const password = hqPassword();
  if (!secret || !password) return null;
  return createHmac('sha256', secret).update(`hq-session-v2\n${password}`).digest('base64url');
}

/** Site password. Missing or empty => the gate stays shut and no asks are loaded. */
export function hqPassword(): string | null {
  const password = process.env.HQ_PASSWORD;
  return password ? password : null;
}

/** True only when a password is set and the session cookie can be signed. */
export function passwordGateReady(): boolean {
  return Boolean(hqPassword() && sessionSecret());
}

/** Server token used to read issues and to comment / remove the label. */
export function githubToken(): string | null {
  return process.env.HQ_GITHUB_TOKEN || null;
}

export const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
} as const;
