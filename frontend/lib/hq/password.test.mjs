// Run: npm run test:hq
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownerFromCookie, signInWithPassword } from './password.ts';
import { isOwner, readSession } from './session.ts';

const SECRET = 's'.repeat(32);

function useEnv(password, secret) {
  if (password === undefined) delete process.env.HQ_PASSWORD;
  else process.env.HQ_PASSWORD = password;
  if (secret === undefined) delete process.env.HQ_SESSION_SECRET;
  else process.env.HQ_SESSION_SECRET = secret;
}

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
