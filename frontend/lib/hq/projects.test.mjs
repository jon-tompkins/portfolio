// Run: npm run test:hq
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { signInWithPassword } from './password.ts';
import { holderOf, httpsUrl, parseCard, xProfile } from './projects.ts';
import { renderProject } from '../../app/(hq)/hq/p/[slug]/screen.tsx';

const realFetch = globalThis.fetch;
const saved = { ...process.env };
after(() => {
  globalThis.fetch = realFetch;
  for (const k of ['HQ_PASSWORD', 'HQ_SESSION_SECRET', 'HQ_GITHUB_TOKEN']) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const BODY = `## North star
Test goal

## Owner
Bob

## Live
https://example.com

## X
@example_x

## KPIs
- Signups | 4 | 100
- Paying | ? | 15`;

test('card parsing', () => {
  const card = parseCard(BODY);
  assert.equal(card.northStar, 'Test goal');
  assert.equal(card.owner, 'Bob');
  assert.deepEqual(card.kpis, [
    { name: 'Signups', now: '4', target: '100' },
    { name: 'Paying', now: undefined, target: '15' },
  ]);
  assert.equal(httpsUrl('javascript:alert(1)'), undefined);
  assert.equal(xProfile('@example_x'), 'https://x.com/example_x');
  assert.equal(xProfile('none yet'), undefined);
});

test('next move: Jonto, then QA, then the agent, then assignee', () => {
  assert.equal(holderOf(['Bob', 'needs-jonto']), 'Jonto');
  assert.equal(holderOf(['claude', 'grok']), 'Grok QA');
  assert.equal(holderOf(['Benji']), 'Benji');
  assert.equal(holderOf([], ['someone']), 'someone');
  assert.equal(holderOf([]), 'Unassigned');
});

test('project page: gated, then live, and an unreadable repo is unknown', async () => {
  process.env.HQ_PASSWORD = 'correct-horse';
  process.env.HQ_SESSION_SECRET = 's'.repeat(32);
  process.env.HQ_GITHUB_TOKEN = 'test-token-not-real';
  globalThis.fetch = async () => {
    throw new Error('no fetch while logged out');
  };
  const out = renderToStaticMarkup(await renderProject({ slug: 'trancher' }));
  assert.match(out, /type="password"/);
  assert.equal(out.includes('Trancher'), false);

  const { session } = signInWithPassword('correct-horse');
  const row = { state: 'open', comments: 0, updated_at: '2026-01-02T00:00:00Z', repository_url: '', assignees: [] };
  globalThis.fetch = async (url) =>
    String(url).includes('/agent-dashboard/')
      ? Response.json([{ ...row, number: 1, title: '[card] trancher', body: BODY, html_url: 'https://github.com/c/1', labels: [] }])
      : Response.json([
          { ...row, number: 7, title: 'An issue', body: '', html_url: 'https://github.com/i/7', labels: [{ name: 'Bob' }] },
          { ...row, number: 8, title: 'A pull request', body: '', html_url: 'https://github.com/i/8', labels: [], pull_request: {} },
        ]);
  const html = renderToStaticMarkup(await renderProject({ slug: 'trancher', cookie: session }));
  for (const s of ['Test goal', 'https://example.com', 'https://x.com/example_x', 'An issue', 'Trancher Lead', 'not tracked yet']) {
    assert.ok(html.includes(s), s);
  }
  assert.equal(html.includes('A pull request'), false);

  globalThis.fetch = async () => Response.json({ message: 'Not Found' }, { status: 404 });
  const unseen = renderToStaticMarkup(await renderProject({ slug: 'trancher', cookie: session }));
  assert.match(unseen, /unknown, not zero/);
  assert.match(unseen, /cannot read agent-dashboard/);
  assert.match(renderToStaticMarkup(await renderProject({ slug: 'nope', cookie: session })), /No such project/);
});
