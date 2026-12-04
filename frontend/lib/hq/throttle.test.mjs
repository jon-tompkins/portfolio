// Run: npm run test:hq
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THROTTLE_MAX_TRIES, THROTTLE_WINDOW_MS, clearTries, clientKey, takeTry } from './throttle.ts';

test('an address gets a fixed number of tries per window, then is refused', () => {
  const t0 = 1_000_000;
  for (let i = 0; i < THROTTLE_MAX_TRIES; i++) assert.equal(takeTry('1.1.1.1', t0 + i), true);
  assert.equal(takeTry('1.1.1.1', t0 + 10), false);
  assert.equal(takeTry('1.1.1.1', t0 + THROTTLE_WINDOW_MS - 1), false);
  // Another address is not affected.
  assert.equal(takeTry('2.2.2.2', t0 + 10), true);
  // The window ends, and the count starts over.
  assert.equal(takeTry('1.1.1.1', t0 + THROTTLE_WINDOW_MS), true);
});

test('a correct password gives the tries back', () => {
  const t0 = 5_000_000_000;
  for (let i = 0; i < THROTTLE_MAX_TRIES; i++) takeTry('3.3.3.3', t0);
  assert.equal(takeTry('3.3.3.3', t0), false);
  clearTries('3.3.3.3');
  assert.equal(takeTry('3.3.3.3', t0), true);
});

test('the key is the address the platform reports', () => {
  assert.equal(clientKey('9.9.9.9', '8.8.8.8, 10.0.0.1'), '9.9.9.9');
  assert.equal(clientKey(null, ' 8.8.8.8 , 10.0.0.1'), '8.8.8.8');
  assert.equal(clientKey(null, null), 'unknown');
  assert.equal(clientKey('', ''), 'unknown');
});
