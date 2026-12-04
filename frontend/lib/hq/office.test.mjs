// Run: npm run test:hq
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { hqAccess } from './gate.ts';
import { classifyOfficeIssues, fetchOfficeSnapshot, mergeSearchIssues } from './office.ts';
import { signInWithPassword } from './password.ts';
import OfficeFloor from '../../app/(hq)/hq/office/OfficeFloor.tsx';
import { renderOffice } from '../../app/(hq)/hq/office/screen.tsx';

const SECRET = 's'.repeat(32);
const TOKEN = 'test-token-not-real';

function useEnv(password, secret, token) {
  if (password === undefined) delete process.env.HQ_PASSWORD;
  else process.env.HQ_PASSWORD = password;
  if (secret === undefined) delete process.env.HQ_SESSION_SECRET;
  else process.env.HQ_SESSION_SECRET = secret;
  if (token === undefined) delete process.env.HQ_GITHUB_TOKEN;
  else process.env.HQ_GITHUB_TOKEN = token;
}

function issue(repo, number, title, labels, pullRequest = false) {
  return {
    number,
    title,
    url: `https://github.com/jon-tompkins/${repo}/issues/${number}`,
    repo,
    labels,
    pullRequest,
  };
}

function roomSlice(html, id) {
  const start = html.indexOf(`data-room="${id}"`);
  assert.notEqual(start, -1, id);
  const end = html.indexOf('</article>', start);
  return html.slice(start, end);
}

describe('hq office', { concurrency: false }, () => {
  let previous;

  before(() => {
    previous = {
      password: process.env.HQ_PASSWORD,
      secret: process.env.HQ_SESSION_SECRET,
      token: process.env.HQ_GITHUB_TOKEN,
      fetch: globalThis.fetch,
    };
  });

  after(() => {
    useEnv(previous.password, previous.secret, previous.token);
    globalThis.fetch = previous.fetch;
  });

  test('label rules: grok is back for QA, claude without grok is queued, pull requests are dropped', () => {
    const merged = mergeSearchIssues([
      issue('staydirect', 10, 'Owner identity', ['claude', 'grok']),
      issue('staydirect', 10, 'Owner identity', ['claude']),
      issue('junto', 164, 'Add JSON-LD to the index', ['claude']),
      issue('junto', 165, 'Choose a name', ['needs-jonto']),
      issue('staydirect', 99, 'Do not show this pull request', ['needs-jonto'], true),
      issue('yTokenize', 4, 'Rollout', ['NEEDS-JONTO']),
    ]);
    const byId = Object.fromEntries(merged.map((item) => [`${item.repo}#${item.number}`, item]));
    assert.equal(byId['staydirect#99'], undefined);
    assert.deepEqual(byId['staydirect#10'].labels.sort(), ['claude', 'grok']);
    assert.deepEqual(byId['yTokenize#4'].labels, ['needs-jonto']);

    const access = {
      staydirect: 'visible',
      junto: 'visible',
      yTokenize: 'visible',
      trancher: 'visible',
      'gb-tearaway': 'unknown',
      'ground-up': 'visible',
      portfolio: 'unknown',
      lobber: 'visible',
    };
    const snapshot = classifyOfficeIssues(merged, access);
    assert.equal(snapshot.rooms.sd.needs, 0);
    assert.equal(snapshot.rooms.sd.queued, 0);
    assert.equal(snapshot.rooms.sd.back, 1);
    assert.equal(snapshot.rooms.sd.wip, 0);
    assert.equal(snapshot.rooms.mj.needs, 1);
    assert.equal(snapshot.rooms.mj.queued, 1);
    assert.equal(snapshot.rooms.mj.back, 0);
    assert.equal(snapshot.rooms.yt.needs, 1);
    assert.equal(snapshot.rooms.box.needs, null);
    assert.equal(snapshot.rooms.box.queued, null);
    assert.equal(snapshot.rooms.box.back, null);
    assert.equal(snapshot.rooms.box.wip, null);
    assert.equal(snapshot.rooms.box.access, 'unknown');
    assert.equal(snapshot.rooms.gu.needs, 0);
    assert.equal(snapshot.extras.find((extra) => extra.repo === 'portfolio').needs, null);
    assert.equal(snapshot.extras.find((extra) => extra.repo === 'lobber').needs, 0);
    assert.equal(snapshot.totals.needs, null);
    assert.ok(snapshot.unseenRepos.includes('gb-tearaway'));
    assert.ok(snapshot.unseenRepos.includes('portfolio'));
    assert.equal(snapshot.rooms.box.needsIssues.length, 0);
  });

  test('in-progress is counted, and a bob ask is queued only after needs-jonto is removed', () => {
    const snapshot = classifyOfficeIssues(
      mergeSearchIssues([
        issue('trancher', 1, 'Being worked on', ['claude', 'in-progress']),
        issue('trancher', 2, 'Finished', ['in-progress', 'grok']),
        issue('trancher', 3, 'Bob ask, unanswered', ['Bob', 'needs-jonto']),
        issue('trancher', 4, 'Bob ask, answered', ['Bob']),
      ]),
      { trancher: 'visible' },
    );
    const room = snapshot.rooms.tr;
    assert.deepEqual([room.needs, room.queued, room.wip, room.back], [1, 1, 1, 1]);
    assert.equal(room.wipIssues[0].number, 1);
    assert.equal(room.queuedIssues[0].number, 4);
    assert.equal(snapshot.rooms.mj.wip, null);
  });

  test('an unfinished search does not turn missing issues into zeros', () => {
    const snapshot = classifyOfficeIssues(
      [issue('junto', 1, 'Seen', ['needs-jonto'])],
      { junto: 'visible', staydirect: 'visible', 'gb-tearaway': 'unknown' },
      { countsReliable: false },
    );
    assert.equal(snapshot.countsReliable, false);
    assert.equal(snapshot.rooms.mj.needs, null);
    assert.equal(snapshot.rooms.sd.needs, null);
    assert.equal(snapshot.rooms.box.needs, null);
    assert.equal(snapshot.totals.needs, null);
    assert.equal(snapshot.rooms.mj.needsIssues.length, 0);
  });

  test('logged-out /hq/office is the password form and contains no office data', async () => {
    useEnv('correct-horse', SECRET, undefined);
    const html = renderToStaticMarkup(await renderOffice({}));
    assert.match(html, /type="password"/);
    assert.match(html, /name="password"/);
    assert.match(html, /action="\/api\/hq\/auth\/password"/);
    assert.match(html, /Continue/);
    const leaked = [
      'data-floor',
      'hq-office',
      'Floor 1',
      'StayDirect',
      'MyJunto',
      'yTokenize',
      'Trancher',
      'eggbot',
      'Back of the Box',
      'Ground Up',
      'needs-jonto',
      'Shelly',
      'Degen Scout',
      'Mail room',
      'Choose the new product name',
      'Do not show this pull request',
      'GitHub unknown',
      'Back for QA',
    ];
    for (const marker of leaked) assert.equal(html.includes(marker), false, marker);
  });

  test('a shut password gate fails closed and still shows no office', async () => {
    useEnv(undefined, SECRET, TOKEN);
    const html = renderToStaticMarkup(await renderOffice({}));
    assert.match(html, /Sign-in is not available/);
    assert.equal(html.includes('type="password"'), false);
    assert.equal(html.includes('data-floor'), false);
    assert.equal(html.includes('StayDirect'), false);
    assert.equal(hqAccess(undefined, undefined).status, 'unavailable');
  });

  test('owner session renders the floor with live counts, and an unseen repo is not zero', async () => {
    useEnv('correct-horse', SECRET, TOKEN);
    const signed = signInWithPassword('correct-horse');
    assert.equal(signed.ok, true);

    const searches = {
      'label:needs-jonto': [
        issue('staydirect', 23, 'Choose the new product name', ['needs-jonto']),
        issue('staydirect', 99, 'Do not show this pull request', ['needs-jonto'], true),
        issue('junto', 165, 'Filed from junto', ['needs-jonto']),
      ],
      'label:claude': [
        issue('junto', 164, 'Add JSON-LD to the index', ['claude']),
        issue('staydirect', 10, 'Owner identity', ['claude', 'grok']),
      ],
      'label:grok': [
        issue('staydirect', 10, 'Owner identity', ['claude', 'grok']),
        issue('trancher', 1, 'Trade terminal sweep', ['grok']),
      ],
    };
    const unseen = new Set(['gb-tearaway', 'portfolio']);
    globalThis.fetch = async (url) => {
      const u = decodeURIComponent(String(url));
      if (u.includes('/search/issues')) {
        // One query with "label:a,b,c" (OR). Return every list it names, duplicates included.
        const wanted = (/label:(\S+)/.exec(u)?.[1] || '').split(',');
        const found = wanted.flatMap((label) => searches[`label:${label}`] || []);
        const items = found.map((item) => ({
          number: item.number,
          title: item.title,
          html_url: item.url,
          repository_url: `https://api.github.com/repos/jon-tompkins/${item.repo}`,
          labels: item.labels.map((name) => ({ name })),
          pull_request: item.pullRequest ? { url: item.url } : undefined,
        }));
        return Response.json({ items, total_count: items.length, incomplete_results: false });
      }
      const repo = u.split('/repos/jon-tompkins/')[1]?.split(/[?#]/)[0];
      if (repo && unseen.has(repo)) return Response.json({ message: 'Not Found' }, { status: 404 });
      if (repo) return Response.json({ name: repo });
      throw new Error(`unexpected github url ${u.split('?')[0]}`);
    };

    const html = renderToStaticMarkup(await renderOffice({ cookie: signed.session }));
    assert.equal(html.includes('type="password"'), false);
    assert.match(html, /data-floor="office"/);
    assert.match(html, /Inbox/);
    assert.match(html, /Office/);
    assert.match(html, /Choose the new product name/);
    assert.match(html, /Add JSON-LD to the index/);
    assert.match(html, /Shelly/);
    assert.equal(html.includes('Do not show this pull request'), false);
    assert.match(html, /data-total="needs"><b>unknown<\/b>/);
    assert.match(html, /not live activity/);
    assert.equal(html.includes('12:20'), false);
    assert.equal(html.includes('other asks'), false);

    const sd = roomSlice(html, 'sd');
    assert.match(sd, /needs Jonto 1/);
    assert.match(sd, /back for QA 1/);
    assert.equal(/queued [1-9]/.test(sd), false);

    const box = roomSlice(html, 'box');
    assert.match(box, /GitHub unknown/);
    assert.equal(box.includes('needs Jonto 0'), false);
    assert.equal(box.includes('×0'), false);

    const yt = roomSlice(html, 'yt');
    assert.match(yt, /needs Jonto 0/);
    assert.match(html, /portfolio <b>unknown<\/b>/);
  });

  test('only in-progress lights an owner screen, and a hold card dims the room', () => {
    const snapshot = classifyOfficeIssues(
      mergeSearchIssues([issue('trancher', 1, 'Working', ['in-progress']), issue('junto', 2, 'Waiting', ['claude'])]),
      { trancher: 'visible', junto: 'visible', staydirect: 'visible' },
    );
    const card = { url: '', updatedAt: '', kpis: [], owner: 'Bob' };
    const cards = new Map([['trancher', card], ['junto', card], ['staydirect', { ...card, status: 'On hold' }]]);
    const html = renderToStaticMarkup(OfficeFloor({ login: 'x', snapshot, cards, error: null }));
    assert.match(roomSlice(html, 'tr'), /agent dev on/);
    assert.equal(roomSlice(html, 'mj').includes('agent dev on'), false);
    assert.match(html, /class="card room hold" data-room="sd"/);
    assert.equal(html.includes('class="card room hold" data-room="tr"'), false);
  });

  test('owner without a usable GitHub read still sees the floor, with unknown counts', async () => {
    useEnv('correct-horse', SECRET, undefined);
    const signed = signInWithPassword('correct-horse');
    assert.equal(signed.ok, true);
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      throw new Error('fetch should not run without a token');
    };
    const html = renderToStaticMarkup(await renderOffice({ cookie: signed.session }));
    assert.equal(called, false);
    assert.equal(html.includes('type="password"'), false);
    assert.match(html, /data-floor="office"/);
    assert.match(html, /GitHub unknown/);
    assert.equal(html.includes('needs Jonto 0'), false);
    assert.equal(html.includes('HQ_GITHUB_TOKEN'), true);
    assert.equal(html.includes(TOKEN), false);
  });

  test('one search covers every label, and bob only counts in the listed repos', async () => {
    useEnv('correct-horse', SECRET, TOKEN);
    let searches = 0;
    globalThis.fetch = async (url) => {
      const u = decodeURIComponent(String(url));
      if (u.includes('/search/issues')) {
        searches += 1;
        assert.match(u, /label:needs-jonto,claude,bob,in-progress,grok /);
        const item = (repo, number, labels) => ({
          number,
          title: `${repo} ${number}`,
          html_url: `https://github.com/jon-tompkins/${repo}/issues/${number}`,
          repository_url: `https://api.github.com/repos/jon-tompkins/${repo}`,
          labels: labels.map((name) => ({ name })),
        });
        const items = [
          item('trancher', 27, ['needs-jonto', 'Bob']),
          item('trancher', 30, ['Bob']),
          item('aegis-public', 34, ['bob', 'aegis']),
          item('aegis-public', 35, ['bob', 'in-progress']),
        ];
        return Response.json({ items, total_count: items.length, incomplete_results: false });
      }
      return Response.json({ name: 'repo' });
    };
    const snapshot = await fetchOfficeSnapshot();
    assert.equal(searches, 1);
    assert.equal(snapshot.rooms.tr.needs, 1);
    assert.equal(snapshot.rooms.tr.queued, 1);
    assert.deepEqual(snapshot.extras.map((extra) => extra.repo), ['portfolio', 'lobber', 'agent-dashboard', 'aegis-public']);
    const aegis = snapshot.extras.find((extra) => extra.repo === 'aegis-public');
    assert.equal(aegis.queued, 0);
    assert.equal(aegis.wip, 1);
  });

  test('a spent rate limit is an error, never "this token cannot read the repo"', async () => {
    useEnv('correct-horse', SECRET, TOKEN);
    const signed = signInWithPassword('correct-horse');
    globalThis.fetch = async () =>
      Response.json({ message: 'API rate limit exceeded for user ID 1.' }, { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
    await assert.rejects(fetchOfficeSnapshot(), /rate limit reached/);
    const html = renderToStaticMarkup(await renderOffice({ cookie: signed.session }));
    assert.match(html, /GitHub rate limit reached\. Wait a minute, then reload\./);
    assert.equal(html.includes('Unseen by this token'), false);
  });
});
