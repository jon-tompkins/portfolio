/**
 * Same-origin check for /hq POSTs.
 * Chrome sends `Origin: null` on a same-origin form POST when the page's
 * Referrer-Policy is no-referrer. `Sec-Fetch-Site` is set by the browser, so
 * `same-origin` plus that null origin is still this site. A cross-site POST
 * cannot claim `Sec-Fetch-Site: same-origin`.
 */
export function requestIsSameOrigin(origin: string | null, site: string | null, expected: string): boolean {
  if (site && site !== 'same-origin') return false;
  if (origin === expected) return true;
  return origin === 'null' && site === 'same-origin';
}
