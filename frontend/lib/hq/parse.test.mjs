// Run: npm run test:hq   (Node 22.6+ strips the TypeScript types in parse.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAskBody, optionsFor } from './parse.ts';

test('markdown headings with bold list options', () => {
  const p = parseAskBody(`## Ask
Pick a widget color?

## Options
- **A (pick): Blue.** Matches the logo.
- **B: Green.** Brighter.

Extra note about suppliers.

## Default
Blue after 3 weekdays.

## Unblocks
The widget launch.`);
  assert.equal(p.parsed, true);
  assert.deepEqual(p.options.map((o) => [o.key, o.label, !!o.recommended]), [['A', 'Blue', true], ['B', 'Green', false]]);
  assert.equal(p.options[0].detail, 'Matches the logo.');
  assert.match(p.context, /Pick a widget color\?/);
  assert.match(p.context, /Extra note about suppliers/);
  assert.equal(p.default, 'Blue after 3 weekdays.');
  assert.equal(p.unblocks, 'The widget launch.');
});

test('plain inline options on one line', () => {
  const p = parseAskBody(`Ask: Should we ship the nav PR?
Options: A Merge as is (pick: CI is green; small change). B Request changes. C Close it.
Default: no default, waits
Unblocks: The nav.

Search note: nothing similar found.`);
  assert.equal(p.parsed, true);
  assert.deepEqual(p.options.map((o) => o.key), ['A', 'B', 'C']);
  assert.equal(p.options[0].label, 'Merge as is');
  assert.equal(p.options[0].recommended, true);
  assert.equal(p.options[0].detail, 'CI is green; small change');
  assert.equal(p.options[2].label, 'Close it');
  assert.equal(p.default, 'no default, waits');
  assert.equal(p.unblocks, 'The nav.');
  assert.match(p.context, /Search note: nothing similar found/);
});

test('bold inline labels, "(my pick)" and paren on Default', () => {
  const p = parseAskBody(`**Ask:** Create the account?

**Options:**
- A (my pick): Create it now. Secures the handle.
- B: Wait.

**Default (3 weekdays):** none.

**Unblocks:** posting.

Already decided: handle is free.`);
  assert.equal(p.parsed, true);
  assert.equal(p.options[0].recommended, true);
  assert.equal(p.options[0].label, 'Create it now');
  assert.equal(p.options[1].label, 'Wait');
  assert.equal(p.default, '(3 weekdays) none.');
  assert.equal(p.unblocks, 'posting.');
  assert.match(p.context, /Already decided: handle is free/);
});

test('approve / deny word options', () => {
  const p = parseAskBody(`Context: Merge PR #9?

Options:
- Approve (recommended): merge it.
- Deny: leave it open.`);
  assert.equal(p.parsed, true);
  assert.deepEqual(p.options.map((o) => [o.key, o.label, !!o.recommended]), [['approve', 'Approve', true], ['deny', 'Deny', false]]);
});

test('unparseable body keeps everything and falls back to approve/deny/comment', () => {
  const body = 'Can you look at the billing page and tell me if it is fine?';
  const p = parseAskBody(body);
  assert.equal(p.parsed, false);
  assert.equal(p.context, body);
  assert.deepEqual(optionsFor(p).map((o) => o.key), ['approve', 'deny', 'comment']);
});

test('empty body never throws', () => {
  const p = parseAskBody(null);
  assert.equal(p.parsed, false);
  assert.equal(p.context, '');
});

test('a bold key with the text after it uses the first sentence as the button label', () => {
  const body = `**Ask:** Sending is blocked.

**Options:**
- **A (pick):** Keep the address requirement. Enter it yourself at \`/admin/free-editions\`.
- **B:** Drop the address requirement so free editions can send without it. I would not pick this.
- **C:** Leave free editions off for now.

**Unblocks:** Box QA re-checks.`;
  const ask = parseAskBody(body);
  assert.equal(ask.parsed, true);
  assert.deepEqual(
    ask.options.map((o) => [o.key, o.label, Boolean(o.recommended)]),
    [
      ['A', 'Keep the address requirement', true],
      ['B', 'Drop the address requirement so free editions can send without it', false],
      ['C', 'Leave free editions off for now', false],
    ],
  );
  assert.equal(ask.options[0].detail, 'Enter it yourself at `/admin/free-editions`.');
  assert.equal(ask.options[2].detail, undefined);
});
