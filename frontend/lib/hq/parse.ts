// Parses the needs-jonto issue body convention bots already use:
//   Ask / Context, Options (A/B/C or Approve/Deny, one marked pick/recommended),
//   Default, Unblocks.
// Headings may be markdown (`## Options`), bold (`**Options:**`) or plain
// (`Options:`). Options may be a list or a single inline line
// (`Options: A Foo (pick: why). B Bar. C Baz.`).
// Nothing in the body is ever dropped: anything that is not an option, the
// default or the unblocks line stays in `context`.
// Dependency-free on purpose so it can be unit tested with plain `node --test`.

import type { AskOption, ParsedAsk } from './types';

type Bucket = 'context' | 'options' | 'default' | 'unblocks';

const SECTION_WORDS: Record<string, Bucket> = {
  ask: 'context',
  context: 'context',
  question: 'context',
  background: 'context',
  why: 'context',
  options: 'options',
  option: 'options',
  choices: 'options',
  default: 'default',
  unblocks: 'unblocks',
  unblock: 'unblocks',
};

const HEADER_RE =
  /^(#{1,6}\s+)?(\*\*|__)?\s*(ask|context|question|background|why|options?|choices|default|unblocks?)\b\s*(\([^)]*\))?\s*(:)?\s*(\*\*|__)?\s*(:)?\s*(.*)$/i;

type Header = { bucket: Bucket; word: string; paren?: string; rest: string; heading: boolean };

function matchHeader(line: string): Header | null {
  const m = HEADER_RE.exec(line.trim());
  if (!m) return null;
  const heading = Boolean(m[1]);
  const colon = Boolean(m[5] || m[7]);
  // A bare word at the start of a sentence ("Default is ...") is not a header.
  if (!heading && !colon) return null;
  // A markdown heading must not carry trailing prose ("## Options we skipped").
  if (heading && m[8].trim() && !colon) return null;
  const word = m[3].toLowerCase();
  return { bucket: SECTION_WORDS[word], word, paren: m[4]?.slice(1, -1).trim(), rest: m[8].trim(), heading };
}

const LIST_ITEM_RE = /^\s*(?:[-*+]|\d{1,2}[.)])\s+(.*)$/;
const ANY_HEADING_RE = /^\s*#{1,6}\s+\S/;

function stripBoldPrefix(text: string): { head: string; tail: string; bold: boolean } {
  const t = text.trim();
  const m = /^(\*\*|__)([\s\S]+?)\1\s*([\s\S]*)$/.exec(t);
  if (m) return { head: m[2].trim(), tail: m[3].trim(), bold: true };
  return { head: t, tail: '', bold: false };
}

const PICK_RE = /\b(?:bot'?s\s+|my\s+)?(?:pick|recommended|recommend)\b/i;
const LETTER_KEY_RE = /^(?:option\s+)?([A-H]|\d{1,2})(?:\s*\(([^)]*)\))?(?:\s*[:.)\-—–]\s*|\s+)([\s\S]*)$/;
const WORD_KEY_RE =
  /^(approve|deny|yes|no|reject|accept|merge|skip|defer|wait|later)(?:\s*\(([^)]*)\))?\s*[:.\-—–]\s*([\s\S]*)$/i;

function cleanup(s: string): string {
  return s.replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
}

function splitFirstSentence(text: string): { label: string; detail: string } {
  const t = text.trim();
  const m = /^([\s\S]*?[.!?])\s+([\s\S]+)$/.exec(t);
  if (m && m[1].length >= 2) return { label: m[1], detail: m[2] };
  return { label: t, detail: '' };
}

/** Turns one option chunk (already without list marker) into an option. */
export function parseOptionChunk(raw: string): AskOption | null {
  const { head, tail, bold } = stripBoldPrefix(raw);
  let key = '';
  let paren: string | undefined;
  let rest = '';
  const lm = LETTER_KEY_RE.exec(head);
  const wm = lm ? null : WORD_KEY_RE.exec(head);
  if (lm) {
    key = lm[1].toUpperCase();
    paren = lm[2];
    rest = lm[3];
  } else if (wm) {
    key = wm[1].toLowerCase();
    paren = wm[2];
    rest = wm[3];
    // "Approve: details" -> label is the word itself.
    const word = wm[1][0].toUpperCase() + wm[1].slice(1).toLowerCase();
    const detail = cleanup([rest, tail].filter(Boolean).join(' '));
    return { key, label: word, detail: detail || undefined, recommended: Boolean(paren && PICK_RE.test(paren)) || undefined };
  } else {
    return null;
  }

  let recommended = Boolean(paren && PICK_RE.test(paren));
  let label: string;
  let detail: string;

  // Inline pick marker after the label: "Today-first (pick: why ...)."
  const inlinePick = /^([\s\S]*?)\s*\((?:bot'?s\s+|my\s+)?(?:pick|recommended)\b[:,;]?\s*([^)]*)\)\s*\.?\s*([\s\S]*)$/i.exec(rest);
  if (inlinePick && inlinePick[1].trim()) {
    recommended = true;
    label = inlinePick[1];
    detail = [inlinePick[2], inlinePick[3], tail].filter(Boolean).join(' ');
  } else if (bold && rest.trim()) {
    label = rest;
    detail = tail;
  } else if (bold) {
    // "**A (pick):** Keep the address. Enter it yourself ..." has only the key in bold.
    const s = splitFirstSentence(tail);
    label = s.label;
    detail = s.detail;
  } else {
    const s = splitFirstSentence(rest);
    label = s.label;
    detail = [s.detail, tail].filter(Boolean).join(' ');
  }
  if (!recommended && /\((?:bot'?s\s+|my\s+)?(?:pick|recommended)\)/i.test(raw)) recommended = true;

  label = cleanup(label).replace(/[.:;,]\s*$/, '');
  // Very long labels: keep the lead-in on the button, the rest as detail.
  if (label.length > 100) {
    const cut = label.slice(15, 90).search(/[:;]\s/);
    if (cut >= 0) {
      detail = `${label.slice(15 + cut + 1).trim()} ${detail}`;
      label = label.slice(0, 15 + cut);
    }
  }
  if (!label) label = `Option ${key}`;
  const d = cleanup(detail);
  return { key, label, detail: d || undefined, recommended: recommended || undefined };
}

/** Splits "A Foo (pick: x). B Bar. C Baz." on sequential letter markers. */
export function splitInlineOptions(text: string): string[] {
  const t = text.replace(/\s+/g, ' ').trim();
  const starts: number[] = [];
  let expected = 'A'.charCodeAt(0);
  let from = 0;
  for (;;) {
    const letter = String.fromCharCode(expected);
    const re = new RegExp(`(^|[.;!?]\\s+|\\)\\s+)(?:\\*\\*)?(?:Option\\s+)?${letter}(?:\\*\\*)?(?=\\s|[:.)\\-—–(])`, 'g');
    re.lastIndex = from;
    const m = re.exec(t);
    if (!m) break;
    const idx = m.index + m[1].length;
    starts.push(idx);
    from = idx + 1;
    expected += 1;
    if (expected > 'H'.charCodeAt(0)) break;
  }
  if (starts.length < 2) return [];
  return starts.map((s, i) => t.slice(s, i + 1 < starts.length ? starts[i + 1] : undefined).trim());
}

function parseOptionsSection(lines: string[], ctx: string[]): AskOption[] {
  const items: string[] = [];
  let current: string[] | null = null;
  let sawItem = false;
  const loose: string[] = [];

  for (const line of lines) {
    const li = LIST_ITEM_RE.exec(line);
    if (li) {
      if (current) items.push(current.join(' '));
      current = [li[1]];
      sawItem = true;
      continue;
    }
    if (!line.trim()) {
      if (current) items.push(current.join(' '));
      current = null;
      loose.push(line);
      continue;
    }
    if (current) {
      current.push(line.trim());
      continue;
    }
    loose.push(line);
  }
  if (current) items.push(current.join(' '));

  if (sawItem) {
    const opts: AskOption[] = [];
    for (const item of items) {
      const o = parseOptionChunk(item);
      if (o) opts.push(o);
      else ctx.push(`- ${item}`);
    }
    // Prose around the list (e.g. "Needed for Preview and Production ...") is context.
    const extra = loose.join('\n').trim();
    if (extra) ctx.push('', extra);
    return opts;
  }

  // No list: try inline letters on the first paragraph; keep the rest as context.
  const text = lines.join('\n').trim();
  const [first, ...more] = text.split(/\n\s*\n/);
  const chunks = splitInlineOptions(first);
  const opts = chunks.map(parseOptionChunk).filter((o): o is AskOption => Boolean(o));
  if (opts.length >= 2) {
    const extra = more.join('\n\n').trim();
    if (extra) ctx.push('', extra);
    return opts;
  }
  if (text) ctx.push('', `Options: ${text}`);
  return [];
}

export function parseAskBody(body: string | null | undefined): ParsedAsk {
  const src = (body ?? '').replace(/\r\n?/g, '\n');
  const lines = src.split('\n');

  const ctx: string[] = [];
  const optionLines: string[] = [];
  const defaults: string[] = [];
  const unblocks: string[] = [];
  let sawOptionsHeader = false;

  let bucket: Bucket = 'context';
  // Inline sections ("Default: none, waits") end at the next blank line.
  let inline = false;
  for (const line of lines) {
    const h = matchHeader(line);
    if (h) {
      bucket = h.bucket;
      inline = Boolean(h.rest);
      if (bucket === 'options') sawOptionsHeader = true;
      const restWithParen = h.paren && bucket !== 'options' ? `(${h.paren}) ${h.rest}`.trim() : h.rest;
      if (bucket === 'context') {
        if (restWithParen) ctx.push(restWithParen);
      } else if (bucket === 'options') {
        if (restWithParen) optionLines.push(restWithParen);
      } else if (bucket === 'default') {
        if (restWithParen) defaults.push(restWithParen);
      } else if (restWithParen) unblocks.push(restWithParen);
      continue;
    }
    if (ANY_HEADING_RE.test(line)) {
      bucket = 'context';
      inline = false;
      ctx.push(line);
      continue;
    }
    if (inline && !line.trim()) {
      bucket = 'context';
      inline = false;
      ctx.push(line);
      continue;
    }
    if (bucket === 'options') optionLines.push(line);
    else if (bucket === 'default') defaults.push(line);
    else if (bucket === 'unblocks') unblocks.push(line);
    else ctx.push(line);
  }

  const options = sawOptionsHeader ? parseOptionsSection(optionLines, ctx) : [];

  const tidy = (xs: string[]) => xs.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const context = tidy(ctx);
  const parsed = options.length >= 2;

  return {
    context: context || src.trim(),
    options: parsed ? options : [],
    default: tidy(defaults) || undefined,
    unblocks: tidy(unblocks) || undefined,
    parsed,
  };
}

/** Comment-only is not parsed from the issue. The label string is part of the posted comment, so it stays stable. */
export const COMMENT_ONLY: AskOption = {
  key: 'comment',
  label: 'Comment only',
  detail: 'Posts your note. Keeps the needs-jonto label.',
};

export const FALLBACK_OPTIONS: AskOption[] = [
  { key: 'approve', label: 'Approve' },
  { key: 'deny', label: 'Deny' },
  COMMENT_ONLY,
];

/** Options the inbox offers for an ask (parsed, or the safe fallback). */
export function optionsFor(p: ParsedAsk): AskOption[] {
  return p.parsed ? p.options : FALLBACK_OPTIONS;
}
