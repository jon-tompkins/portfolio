import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FALLBACK_OPTIONS, parseAsk } from '@/lib/hq/parse';

// Fixtures are synthetic copies of the formats the bots use. Never paste real
// issue bodies here: some come from private repos and this repo is public.
const fixture = (n: string) => readFileSync(`tests/hq/${n}`, 'utf8');
const picks = (a: ReturnType<typeof parseAsk>) => a.options.filter((o) => o.recommended).map((o) => o.key);

describe('parseAsk', () => {
  it('parses "## Ask / ## Options" headings with bold bullet options', () => {
    const a = parseAsk(fixture('fixture-headings.md'));
    expect(a.parsed).toBe(true);
    expect(a.options.map((o) => o.key)).toEqual(['A', 'B', 'C']);
    expect(picks(a)).toEqual(['A']);
    expect(a.options[0].label).toBe('Lead sets the public URL and anon key; you add the secrets');
    expect(a.options[0].detail).toMatch(/Your part: the service key/);
    expect(a.options[2].detail).not.toMatch(/env\.example/); // trailing prose is not part of option C
    expect(a.context).toMatch(/^Can you add the API keys/);
    expect(a.default).toBe('None, waits.');
    expect(a.unblocks).toBe('Working previews and QA for the open PRs.');
  });

  it('parses one-line "Options: A ... (pick: ...). B ... C ..."', () => {
    const a = parseAsk(fixture('fixture-inline.md'));
    expect(a.options.map((o) => [o.key, o.label])).toEqual([
      ['A', 'Merge as is'],
      ['B', 'Request changes'],
      ['C', 'Close it in favor of the redesign nav'],
    ]);
    expect(picks(a)).toEqual(['A']);
    expect(a.options[0].detail).toMatch(/CI is green/);
    expect(a.default).toBe('no default, waits');
    expect(a.unblocks).toBe('The nav part of the redesign.');
  });

  it('parses "**Ask:**" bold labels, "(my pick)" and "**Default (3 weekdays):**"', () => {
    const a = parseAsk(fixture('fixture-bold.md'));
    expect(a.options.map((o) => o.key)).toEqual(['A', 'B', 'C']);
    expect(picks(a)).toEqual(['A']);
    expect(a.options[0].label).toBe('User picks per ladder, default = stay as a claim');
    expect(a.options[2].label).toBe('Always reroll again (loop)');
    expect(a.options[2].detail).not.toMatch(/Default/);
    expect(a.default).toBe('(3 weekdays) none. Only you can decide, so nothing ships until you do.');
    expect(a.unblocks).toBe('Filing the ladder UI issue.');
    expect(a.context).toMatch(/^When a rung's rerolled buy fills/);
  });

  it('finds a "(pick: ...)" marker late in an inline option', () => {
    const a = parseAsk(fixture('fixture-late-pick.md'));
    expect(picks(a)).toEqual(['A']);
    expect(a.options[0].label).toBe('Give me read access or an API token stored as a secret, so I can check run errors');
  });

  it('handles Approve / Deny bullets and "(recommended)"', () => {
    const a = parseAsk('## Context\nShip it?\n\n## Options\n- Approve (recommended): ship today\n- Deny: hold\n');
    expect(a.options.map((o) => o.key)).toEqual(['Approve', 'Deny']);
    expect(picks(a)).toEqual(['Approve']);
    expect(a.options[0].label).toBe('ship today');
  });

  it('falls back to Approve / Deny / Comment only and keeps the body when there are no options', () => {
    const body = 'Please look at the dashboard and tell me if the numbers are right.';
    const a = parseAsk(body);
    expect(a.parsed).toBe(false);
    expect(a.options).toEqual(FALLBACK_OPTIONS);
    expect(a.context).toBe(body);
  });

  it('falls back when only one option is found, and on empty bodies', () => {
    expect(parseAsk('Options: A do the thing').parsed).toBe(false);
    expect(parseAsk(null)).toMatchObject({ parsed: false, context: '' });
  });
});
