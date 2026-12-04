// Run: npm run test:hq
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestIsSameOrigin } from './origin.ts';
import { ownerFromCookie, signInWithPassword } from './password.ts';
import { isOwner, readSession } from './session.ts';

const SECRET = 's'.repeat(32);

function useEnv(password, secret) {
  if (password === undefined) delete process.env.HQ_PASSWORD;
  else process.env.HQ_PASSWORD = password;
  if (secret === undefined) delete process.env.HQ_SESSION_SECRET;
  else process.env.HQ_SESSION_SECRET = secret;
}

test('form posts with Origin null are same-origin only when the browser says so', () => {
  const here = 'https://www.jonto.xyz';
  assert.equal(requestIsSameOrigin(here, 'same-origin', here), true);
  assert.equal(requestIsSameOrigin(here, null, here), true);
  // Chrome + Referrer-Policy: no-referrer on a same-origin form POST.
  assert.equal(requestIsSameOrigin('null', 'same-origin', here), true);
  assert.equal(requestIsSameOrigin('null', null, here), false);
  assert.equal(requestIsSameOrigin('null', 'cross-site', here), false);
  assert.equal(requestIsSameOrigin('https://evil.example', 'cross-site', here), false);
  assert.equal(requestIsSameOrigin('https://evil.example', 'same-origin', here), false);
  assert.equal(requestIsSameOrigin(null, 'same-origin', here), false);
});

test('wrong or missing password never opens an owner session, and missing env fails closed', () => {
  const previous = { password: process.env.HQ_PASSWORD, secret: process.env.HQ_SESSION_SECRET };
  try {
    useEnv('correct-horse', SECRET);

    const wrong = signInWithPassword('nope');
    assert.deepEqual(wrong, { ok: false, reason: 'denied' });
    assert.equal('session' in wrong, false);
    assert.equal(ownerFromCookie(undefined), null);
    assert.equal(isOwner(readSession(undefined)), false);

    const empty = signInWithPassword('');
    assert.deepEqual(empty, { ok: false, reason: 'denied' });
    const missingField = signInWithPassword(null);
    assert.deepEqual(missingField, { ok: false, reason: 'denied' });
    // Different lengths must not throw; both are denied and neither is a session.
    assert.equal(signInWithPassword('x').ok, false);
    assert.equal(signInWithPassword('correct-horse-and-then-some').ok, false);

    const good = signInWithPassword('correct-horse');
    assert.equal(good.ok, true);
    assert.equal(isOwner(readSession(good.session)), true);
    assert.equal(readSession(good.session).login, 'jon-tompkins');
    assert.equal(readSession(good.session).id, 22307521);
    assert.deepEqual(ownerFromCookie(good.session), { login: 'jon-tompkins', id: 22307521 });

    useEnv(undefined, SECRET);
    assert.deepEqual(signInWithPassword('correct-horse'), { ok: false, reason: 'unavailable' });
    assert.equal(ownerFromCookie(good.session), null);

    useEnv('', SECRET);
    assert.deepEqual(signInWithPassword('correct-horse'), { ok: false, reason: 'unavailable' });
    assert.equal(ownerFromCookie(good.session), null);

    useEnv('correct-horse', undefined);
    assert.deepEqual(signInWithPassword('correct-horse'), { ok: false, reason: 'unavailable' });
    assert.equal(ownerFromCookie(good.session), null);

    useEnv('correct-horse', 'short-secret');
    assert.deepEqual(signInWithPassword('correct-horse'), { ok: false, reason: 'unavailable' });
    assert.equal(ownerFromCookie(good.session), null);
    assert.equal(readSession(good.session), null);
  } finally {
    useEnv(previous.password, previous.secret);
  }
});

test('changing the password signs out sessions made with the old one', () => {
  const previous = { password: process.env.HQ_PASSWORD, secret: process.env.HQ_SESSION_SECRET };
  try {
    useEnv('correct-horse', SECRET);
    const old = signInWithPassword('correct-horse');
    assert.equal(old.ok, true);
    assert.deepEqual(ownerFromCookie(old.session), { login: 'jon-tompkins', id: 22307521 });

    useEnv('battery-staple', SECRET);
    assert.equal(ownerFromCookie(old.session), null);
    assert.equal(readSession(old.session), null);
    const fresh = signInWithPassword('battery-staple');
    assert.equal(fresh.ok, true);
    assert.deepEqual(ownerFromCookie(fresh.session), { login: 'jon-tompkins', id: 22307521 });
  } finally {
    useEnv(previous.password, previous.secret);
  }
});
