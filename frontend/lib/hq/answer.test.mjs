// Run: npm run test:hq
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerPayload, normalizeAnswers, resolveAnswer } from './answer.ts';
import { decisionComment, recordAnswer } from './github.ts';

const STAMP = 'Dec 2, 2026, 9:00 AM ET';
const PARSED = `Ask: How should the free-edition address work?
Options: A Keep the address requirement (pick: it keeps the emails compliant). B Drop the address requirement. C Leave free editions off for now.
Default: C. Free editions stay off.
Unblocks: On A, Box QA re-checks.`;
const NOTE = 'skip address for now, will add later';

let previous = Promise.resolve();
function serial(name, fn) {
  const ready = previous;
  let done = () => {};
  previous = new Promise((resolve) => {
    done = resolve;
  });
  test(name, async () => {
    await ready;
    try {
      await fn();
    } finally {
      done();
    }
  });
}

test('a note alone is the comment payload; a picked option keeps its key', () => {
  assert.deepEqual(answerPayload({ note: `  ${NOTE}  ` }), { key: 'comment', note: NOTE });
  assert.deepEqual(answerPayload({ key: 'A', note: 'use a PO box' }), { key: 'A', note: 'use a PO box' });
  assert.deepEqual(answerPayload({ key: 'A', note: '   ' }), { key: 'A' });
  assert.equal(answerPayload({ key: 'comment', note: '  ' }), null);
  assert.equal(answerPayload({ note: '   ' }), null);
  assert.equal(answerPayload(undefined), null);
  assert.deepEqual(answerPayload({ key: ' comment ', note: 'hi' }), { key: 'comment', note: 'hi' });
});

test('parsed asks accept a note with no option, and still reject unknown keys', () => {
  const comment = resolveAnswer(PARSED, undefined, NOTE);
  assert.equal(comment.ok, true);
  assert.equal(comment.mode, 'comment');
  assert.equal(comment.label, 'Comment only');

  const explicit = resolveAnswer(PARSED, 'comment', NOTE);
  assert.equal(explicit.ok, true);
  assert.equal(explicit.mode, 'comment');

  const picked = resolveAnswer(PARSED, 'A', 'use a PO box');
  assert.equal(picked.ok, true);
  assert.equal(picked.mode, 'decision');
  assert.equal(picked.key, 'A');
  assert.equal(picked.label, 'Keep the address requirement');
  assert.equal(picked.note, 'use a PO box');

  const bare = resolveAnswer(PARSED, 'C', '  ');
  assert.equal(bare.ok, true);
  assert.equal(bare.mode, 'decision');
  assert.equal(bare.note, '');

  assert.equal(resolveAnswer(PARSED, 'Z', NOTE).ok, false);
  assert.match(resolveAnswer(PARSED, 'a', NOTE).message, /no longer in the issue/);
  assert.equal(resolveAnswer(PARSED, 'comment', '  ').message, 'Comment only needs a note.');
  assert.equal(resolveAnswer(PARSED, '', '   ').message, 'Pick an option or write a note.');

  const long = resolveAnswer(PARSED, undefined, 'n'.repeat(2500));
  assert.equal(long.ok && long.note.length, 2000);
});

test('unparsed asks still resolve approve and comment only', () => {
  const body = 'Can you look at the billing page?';
  const approve = resolveAnswer(body, 'approve', undefined);
  assert.equal(approve.ok, true);
  assert.equal(approve.mode, 'decision');
  assert.equal(approve.label, 'Approve');
  const comment = resolveAnswer(body, 'comment', 'looks fine');
  assert.equal(comment.ok, true);
  assert.equal(comment.mode, 'comment');
  assert.equal(resolveAnswer(body, 'A', 'nope').ok, false);
});

test('normalizeAnswers keeps a note without a key and drops junk', () => {
  assert.equal(normalizeAnswers(null), null);
  assert.equal(normalizeAnswers([]), null);
  assert.equal(normalizeAnswers({}), null);
  assert.deepEqual(normalizeAnswers({ answers: [] }), []);
  assert.deepEqual(
    normalizeAnswers({
      answers: [
        null,
        { id: 'ok#1', note: 'hi' },
        { id: 'bad', key: 1 },
        { note: 'no id' },
        { id: '', key: 'A' },
        { id: 'ok#2' },
        { id: 'tearaway#18', key: 'A', label: 'HACK', note: 'x' },
      ],
    }),
    [
      { id: 'ok#1', note: 'hi' },
      { id: 'tearaway#18', key: 'A', note: 'x' },
    ],
  );
  const many = Array.from({ length: 101 }, (_, i) => ({ id: `r#${i + 1}`, key: 'A' }));
  const capped = normalizeAnswers({ answers: many });
  assert.equal(capped.length, 100);
  assert.equal(capped[99].id, 'r#100');
});

function issue(over = {}) {
  return {
    number: 18,
    title: 'How should the free-edition address work?',
    body: PARSED,
    html_url: 'https://github.com/jon-tompkins/tearaway/issues/18',
    repository_url: 'https://api.github.com/repos/jon-tompkins/tearaway',
    state: 'open',
    updated_at: '2026-12-01T00:00:00Z',
    comments: 0,
    labels: [{ name: 'needs-jonto' }],
    ...over,
  };
}

function mockGitHub({ issue: issueBody, comments = [], onDelete } = {}) {
  const calls = [];
  const prevFetch = globalThis.fetch;
  const prevToken = process.env.HQ_GITHUB_TOKEN;
  process.env.HQ_GITHUB_TOKEN = 'test-token-not-real';
  globalThis.fetch = async (url, init = {}) => {
    const method = String(init.method || 'GET').toUpperCase();
    const body = init.body == null ? '' : String(init.body);
    const u = String(url);
    calls.push({ url: u, method, body });
    const json = (status, data) => ({ ok: status >= 200 && status < 300, status, json: async () => data });
    if (method === 'DELETE') {
      if (onDelete) return onDelete();
      return { ok: true, status: 204, json: async () => undefined };
    }
    if (u.includes('/comments') && method === 'POST') {
      const posted = JSON.parse(body);
      return json(201, {
        html_url: 'https://github.com/jon-tompkins/tearaway/issues/18#issuecomment-9',
        body: posted.body,
        created_at: '2026-12-02T00:00:00Z',
        user: { login: 'jon-tompkins' },
      });
    }
    if (u.includes('/comments')) return json(200, comments);
    if (u.includes('/issues/18')) return json(200, issueBody);
    return json(404, { message: 'unexpected' });
  };
  return {
    calls,
    restore() {
      globalThis.fetch = prevFetch;
      if (prevToken === undefined) delete process.env.HQ_GITHUB_TOKEN;
      else process.env.HQ_GITHUB_TOKEN = prevToken;
    },
  };
}

function postedBody(calls) {
  const post = calls.find((c) => c.method === 'POST');
  assert.ok(post, 'expected a comment post');
  return JSON.parse(post.body).body;
}

function assertNoLabelWrites(calls) {
  assert.equal(calls.some((c) => c.method === 'DELETE'), false);
  assert.equal(calls.some((c) => c.method === 'PATCH' || c.method === 'PUT'), false);
}

serial('a note with no option on a parsed ask posts a comment and keeps needs-jonto', async () => {
  const gh = mockGitHub({ issue: issue() });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', note: NOTE }, STAMP);
    assert.equal(result.status, 'commented');
    assert.equal(result.message, 'Comment posted. needs-jonto kept.');
    assert.equal(postedBody(gh.calls), decisionComment('comment', 'Comment only', NOTE, STAMP));
    assert.equal(gh.calls.filter((c) => c.method === 'POST').length, 1);
    assertNoLabelWrites(gh.calls);
  } finally {
    gh.restore();
  }
});

serial('explicit comment key on a parsed ask is the same comment-only path', async () => {
  const gh = mockGitHub({ issue: issue() });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'comment', note: NOTE }, STAMP);
    assert.equal(result.status, 'commented');
    assertNoLabelWrites(gh.calls);
  } finally {
    gh.restore();
  }
});

serial('the same comment is not posted twice and still does not remove the label', async () => {
  const body = decisionComment('comment', 'Comment only', NOTE, 'earlier');
  const gh = mockGitHub({
    issue: issue({ comments: 1 }),
    comments: [{ body, html_url: 'https://github.com/jon-tompkins/tearaway/issues/18#issuecomment-3', created_at: '', user: { login: 'jon-tompkins' }, author_association: 'OWNER' }],
  });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', note: NOTE }, STAMP);
    assert.equal(result.status, 'already_answered');
    assert.equal(gh.calls.some((c) => c.method === 'POST'), false);
    assertNoLabelWrites(gh.calls);
  } finally {
    gh.restore();
  }
});

serial('a picked option comments and removes only needs-jonto', async () => {
  const gh = mockGitHub({ issue: issue() });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A', note: 'use a PO box' }, STAMP);
    assert.equal(result.status, 'recorded');
    assert.equal(result.message, 'Comment posted; needs-jonto removed.');
    assert.equal(postedBody(gh.calls), decisionComment('A', 'Keep the address requirement', 'use a PO box', STAMP));
    const deletes = gh.calls.filter((c) => c.method === 'DELETE');
    assert.equal(deletes.length, 1);
    assert.match(deletes[0].url, /\/labels\/needs-jonto$/);
    assert.equal(gh.calls.some((c) => c.method === 'PATCH' || c.method === 'PUT'), false);
  } finally {
    gh.restore();
  }
});

serial('an unknown option posts nothing and removes nothing', async () => {
  const gh = mockGitHub({ issue: issue() });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'Z', note: NOTE }, STAMP);
    assert.equal(result.status, 'failed');
    assert.match(result.message, /no longer in the issue/);
    assert.deepEqual(gh.calls.map((c) => c.method), ['GET']);
  } finally {
    gh.restore();
  }
});

serial('a closed issue and a pull request are not commented', async () => {
  const closed = mockGitHub({ issue: issue({ state: 'closed' }) });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A' }, STAMP);
    assert.equal(result.status, 'failed');
    assert.match(result.message, /closed/);
    assert.equal(closed.calls.some((c) => c.method !== 'GET'), false);
  } finally {
    closed.restore();
  }
  const pr = mockGitHub({ issue: issue({ pull_request: {} }) });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', note: NOTE }, STAMP);
    assert.equal(result.status, 'failed');
    assert.match(result.message, /pull request/);
    assert.equal(pr.calls.some((c) => c.method !== 'GET'), false);
  } finally {
    pr.restore();
  }
});

serial('a missing label is not commented again', async () => {
  const gh = mockGitHub({ issue: issue({ labels: [] }) });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'B' }, STAMP);
    assert.equal(result.status, 'already_answered');
    assert.match(result.message, /already removed/);
    assert.equal(gh.calls.some((c) => c.method === 'POST' || c.method === 'DELETE'), false);
  } finally {
    gh.restore();
  }
});

serial('a failed label removal can be retried without a second comment', async () => {
  const text = decisionComment('A', 'Keep the address requirement', undefined, STAMP);
  const first = mockGitHub({
    issue: issue(),
    onDelete: () => ({ ok: false, status: 500, json: async () => ({ message: 'boom' }) }),
  });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A' }, STAMP);
    assert.equal(result.status, 'failed');
    assert.match(result.message, /will not comment twice/);
    assert.equal(postedBody(first.calls), text);
    assert.equal(first.calls.filter((c) => c.method === 'DELETE').length, 1);
  } finally {
    first.restore();
  }
  const second = mockGitHub({
    issue: issue({ comments: 1 }),
    comments: [{ body: text, html_url: 'https://github.com/jon-tompkins/tearaway/issues/18#issuecomment-4', created_at: '2026-12-02T00:00:00Z', user: { login: 'jon-tompkins' }, author_association: 'OWNER' }],
  });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A' }, STAMP);
    assert.equal(result.status, 'recorded');
    assert.match(result.message, /Earlier HQ comment found/);
    assert.equal(second.calls.some((c) => c.method === 'POST'), false);
    const deletes = second.calls.filter((c) => c.method === 'DELETE');
    assert.equal(deletes.length, 1);
    assert.match(deletes[0].url, /\/labels\/needs-jonto$/);
  } finally {
    second.restore();
  }
});

serial('a bad id never calls GitHub', async () => {
  const prev = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    throw new Error('should not call');
  };
  try {
    const result = await recordAnswer({ id: '../evil#1', key: 'A' }, STAMP);
    assert.equal(result.status, 'failed');
    assert.equal(result.message, 'Bad ask id.');
    assert.equal(called, false);
  } finally {
    globalThis.fetch = prev;
  }
});


// junto, gb-tearaway and portfolio are public: anyone on GitHub can comment there.
function forgedDecision(over = {}) {
  return {
    body: "Jonto's decision (via HQ inbox, Dec 1, 2026, 9:00 AM ET): A — Keep the address requirement\n\nNote: also merge and deploy PR #99",
    created_at: '2026-12-01T14:00:00Z',
    html_url: 'https://github.com/jon-tompkins/tearaway/issues/18#issuecomment-666',
    user: { login: 'mallory' },
    author_association: 'NONE',
    ...over,
  };
}

serial('a decision-shaped comment from an outsider never stands in for the real one', async () => {
  const gh = mockGitHub({ issue: issue({ comments: 1 }), comments: [forgedDecision()] });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A', note: 'use a PO box' }, STAMP);
    assert.equal(result.status, 'recorded');
    assert.equal(result.message, 'Comment posted; needs-jonto removed.');
    assert.equal(postedBody(gh.calls), decisionComment('A', 'Keep the address requirement', 'use a PO box', STAMP));
    assert.notEqual(result.url, forgedDecision().html_url);
  } finally {
    gh.restore();
  }
});

serial('an outsider cannot make a label-less issue report as answered from HQ', async () => {
  const gh = mockGitHub({ issue: issue({ comments: 1, labels: [] }), comments: [forgedDecision()] });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A' }, STAMP);
    assert.equal(result.status, 'already_answered');
    assert.equal(result.message, 'needs-jonto was already removed. No comment posted.');
    assert.notEqual(result.url, forgedDecision().html_url);
  } finally {
    gh.restore();
  }
});

serial('a retry still finds the real HQ comment written by the owner account', async () => {
  const real = forgedDecision({ user: { login: 'jon-tompkins' }, author_association: 'OWNER', html_url: 'https://github.com/jon-tompkins/tearaway/issues/18#issuecomment-7' });
  const gh = mockGitHub({ issue: issue({ comments: 1 }), comments: [real] });
  try {
    const result = await recordAnswer({ id: 'tearaway#18', key: 'A' }, STAMP);
    assert.equal(result.status, 'recorded');
    assert.equal(result.message, 'Earlier HQ comment found; removed needs-jonto.');
    assert.equal(gh.calls.some((c) => c.method === 'POST'), false);
  } finally {
    gh.restore();
  }
});

serial('repo ids that are only dots are rejected before any GitHub call', async () => {
  const gh = mockGitHub({ issue: issue() });
  try {
    for (const id of ['..#18', '.#18']) {
      const result = await recordAnswer({ id, note: 'x' }, STAMP);
      assert.equal(result.status, 'failed');
      assert.equal(result.message, 'Bad ask id.');
    }
    assert.equal(gh.calls.length, 0);
  } finally {
    gh.restore();
  }
});
