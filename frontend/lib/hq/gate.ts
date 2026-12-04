// Shared owner check for /hq and /hq/office. Same cookie, same fail-closed gate.
import { passwordGateReady } from './config';
import { ownerFromCookie } from './password';
import { isOwner, readSession } from './session';

export const AUTH_MESSAGES = {
  denied: 'Not authorized.',
  error: 'Sign-in failed. Try again.',
  unavailable: 'Sign-in is not available.',
  slow: 'Too many tries. Wait 10 minutes, then try again.',
} as const;

export type HqAccess =
  | { status: 'unavailable' }
  | { status: 'denied' }
  | { status: 'form'; message?: string }
  | { status: 'owner'; login: string };

/** Fail closed when the password gate is not ready. A non-owner cookie never opens HQ. */
export function hqAccess(cookie: string | undefined, auth: string | undefined): HqAccess {
  if (!passwordGateReady()) return { status: 'unavailable' };
  const user = readSession(cookie);
  if (!isOwner(user)) {
    if (user) return { status: 'denied' };
    // "unavailable" is only for a shut gate. A leftover OAuth redirect must not hide the password form.
    const known =
      auth && auth !== 'unavailable' && Object.prototype.hasOwnProperty.call(AUTH_MESSAGES, auth)
        ? AUTH_MESSAGES[auth as keyof typeof AUTH_MESSAGES]
        : undefined;
    return { status: 'form', message: known };
  }
  if (!ownerFromCookie(cookie)) return { status: 'unavailable' };
  return { status: 'owner', login: user.login };
}
