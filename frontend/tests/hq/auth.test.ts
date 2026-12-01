import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { HQ_SESSION_COOKIE } from '@/lib/hq/config';
import { isAuthorized, readHqSession, signHqSession } from '@/lib/hq/session';
import { parseAnswers } from '@/lib/hq/validate';

beforeAll(() => {
  process.env.HQ_SESSION_SECRET = 'x'.repeat(40);
  process.env.HQ_GITHUB_TOKEN = 'test-token';
});

const req = (url: string, init: { cookie?: string; method?: string; body?: unknown; origin?: string } = {}) =>
  new NextRequest(`https://www.jonto.xyz${url}`, {
    method: init.method ?? 'GET',
    headers: {
      ...(init.cookie ? { cookie: `${HQ_SESSION_COOKIE}=${init.cookie}` } : {}),
      ...(init.origin ? { origin: init.origin } : {}),
      ...(init.body ? { 'content-type': 'application/json' } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });

describe('session', () => {
  it('round-trips and rejects tampering and expiry', () => {
    const s = signHqSession({ login: 'jon-tompkins', id: 1 }, 0);
    expect(readHqSession(s, 1)).toEqual({ login: 'jon-tompkins', id: 1 });
    expect(readHqSession(s.slice(0, -2) + 'xx', 1)).toBeNull();
    expect(readHqSession(s, 1000 * 60 * 60 * 24 * 8)).toBeNull();
    expect(readHqSession('garbage')).toBeNull();
  });

  it('only authorizes jon-tompkins', () => {
    expect(isAuthorized({ login: 'Jon-Tompkins', id: 1 })).toBe(true);
    expect(isAuthorized({ login: 'someone-else', id: 2 })).toBe(false);
    expect(isAuthorized(null)).toBe(false);
  });
});

describe('API without the right session reveals nothing', () => {
  // Any GitHub call here would be a leak; fail loudly if one happens.
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    throw new Error('GitHub must not be called');
  });

  it('GET /api/hq/asks -> 401 with no titles, for no session, a forged one, and another user', async () => {
    const { GET } = await import('@/app/api/hq/asks/route');
    const other = signHqSession({ login: 'someone-else', id: 2 });
    for (const cookie of [undefined, 'forged.cookie', other]) {
      const res = await GET(req('/api/hq/asks', { cookie }));
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'unauthorized' });
      expect(res.headers.get('cache-control')).toMatch(/private, no-store/);
      expect(res.headers.get('x-robots-tag')).toMatch(/noindex/);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('POST /api/hq/submit -> 401 without session, 403 cross-site', async () => {
    const { POST } = await import('@/app/api/hq/submit/route');
    const body = { answers: [{ repo: 'jon-tompkins/junto', number: 1, optionKey: 'A' }] };
    expect((await POST(req('/api/hq/submit', { method: 'POST', body, origin: 'https://www.jonto.xyz' }))).status).toBe(401);
    const me = signHqSession({ login: 'jon-tompkins', id: 1 });
    expect((await POST(req('/api/hq/submit', { method: 'POST', body, cookie: me, origin: 'https://evil.example' }))).status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('parseAnswers', () => {
  it('accepts a valid batch and rejects repos outside jon-tompkins', () => {
    expect(parseAnswers({ answers: [{ repo: 'jon-tompkins/junto', number: 3, optionKey: 'A', note: 'x' }] })).toHaveLength(1);
    expect(parseAnswers({ answers: [{ repo: 'someone/repo', number: 3, optionKey: 'A' }] })).toBeNull();
    expect(parseAnswers({ answers: [{ repo: 'jon-tompkins/../x', number: 3, optionKey: 'A' }] })).toBeNull();
    expect(parseAnswers({ answers: [] })).toBeNull();
    expect(parseAnswers(null)).toBeNull();
  });
});
