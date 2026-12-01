// HQ inbox: private, single-user admin surface at /hq. Nothing here is linked
// from the public site.

/** The only GitHub account allowed into /hq. Compared case-insensitively. */
export const HQ_ALLOWED_LOGIN = 'jon-tompkins';

/** The label bots put on issues that wait for a decision. */
export const HQ_LABEL = 'needs-jonto';

/** Search for open asks across every repo the server token can read. */
export const HQ_SEARCH_QUERY = `is:open is:issue label:${HQ_LABEL} user:${HQ_ALLOWED_LOGIN}`;

export const HQ_SESSION_COOKIE = 'hq_session';
export const HQ_STATE_COOKIE = 'hq_oauth';
export const HQ_SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

/** Response headers for every /hq page and API: never indexed, never cached publicly. */
export const HQ_PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
} as const;

export function isAllowedLogin(login: string | null | undefined): boolean {
  return !!login && login.toLowerCase() === HQ_ALLOWED_LOGIN;
}
