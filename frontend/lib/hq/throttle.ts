// Guess limiter for the /hq password form.
// Memory only, so it is per server instance: it stops a tight loop from one address,
// not a patient attacker spread over many addresses. The password still has to be long.

export const THROTTLE_WINDOW_MS = 10 * 60 * 1000;
export const THROTTLE_MAX_TRIES = 5;
const MAX_KEYS = 5000;

type Entry = { tries: number; resetAt: number };
const seen = new Map<string, Entry>();

/** Vercel sets both headers itself, so a client cannot pick its own key. */
export function clientKey(realIp: string | null, forwardedFor: string | null): string {
  const ip = (realIp || (forwardedFor || '').split(',')[0] || '').trim();
  return ip ? ip.slice(0, 64) : 'unknown';
}

/**
 * Counts one try. False when this address has used its tries for the window.
 * Counted before the password is read, so parallel requests cannot slip past.
 */
export function takeTry(key: string, now = Date.now()): boolean {
  const entry = seen.get(key);
  if (!entry || entry.resetAt <= now) {
    if (seen.size >= MAX_KEYS) {
      for (const [k, v] of seen) if (v.resetAt <= now) seen.delete(k);
      if (seen.size >= MAX_KEYS) seen.clear();
    }
    seen.set(key, { tries: 1, resetAt: now + THROTTLE_WINDOW_MS });
    return true;
  }
  if (entry.tries >= THROTTLE_MAX_TRIES) return false;
  entry.tries += 1;
  return true;
}

/** A correct password gives the address its tries back. */
export function clearTries(key: string): void {
  seen.delete(key);
}
