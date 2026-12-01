// Parses the issue-body convention the project bots already use for
// `needs-jonto` asks. Two shapes exist in the wild:
//
//   ## Ask / ## Context            Ask: Should we merge ...?
//   ## Options                      Options: A Merge as is (pick: ...). B Request changes. C Close it.
//   - **A (pick): Do X.** detail    Default: waits
//   - **B: Do Y.**                  Unblocks: The nav part of the redesign.
//   ## Default / ## Unblocks
//
// Anything that cannot be turned into at least two option buttons is still
// shown in full, with the Approve / Deny / Comment only fallback.

export type AskOption = {
  key: string;
  label: string;
  detail?: string;
  recommended?: boolean;
};

export type ParsedAsk = {
  /** True when real options were found in the body. */
  parsed: boolean;
  context: string;
  options: AskOption[];
  default?: string;
  unblocks?: string;
};

export const FALLBACK_OPTIONS: AskOption[] = [
  { key: 'approve', label: 'Approve' },
  { key: 'deny', label: 'Deny' },
  { key: 'comment', label: 'Comment only' },
];

/** Option key that posts a note but does not count as a decision. */
export const COMMENT_ONLY_KEY = 'comment';

type SectionName = 'context' | 'options' | 'default' | 'unblocks';

const SECTION_ALIASES: Record<string, SectionName> = {
  ask: 'context',
  question: 'context',
  context: 'context',
  background: 'context',
  why: 'context',
  options: 'options',
  option: 'options',
  choices: 'options',
  default: 'default',
  unblocks: 'unblocks',
  unblock: 'unblocks',
};

const NAMES = Object.keys(SECTION_ALIASES).join('|');
// "## Options" or "**Options**" on its own line.
const HEADING_RE = new RegExp(`^\\s*(?:#{1,6}\\s*|\\*\\*)(${NAMES})\\b\\s*:?\\s*(?:\\*\\*)?\\s*:?\\s*$`, 'i');
// "Options: A ...", "**Default:** waits" or "**Default (3 weekdays):** none" with
// content on the same line. A parenthetical after the name is kept as content.
const INLINE_RE = new RegExp(`^\\s*(?:\\*\\*)?(${NAMES})\\b\\s*(\\([^)]*\\))?\\s*(?:\\*\\*)?\\s*:\\s*(?:\\*\\*)?\\s*(.*)$`, 'i');

// "(pick)", "(my pick)", "(pick: reason)", "(recommended)", "Bot's pick".
const PICK_PAREN = String.raw`\(\s*(?:my\s+|bot'?s\s+)?(?:pick|recommended|rec\.?)\b[^)]*\)`;
const PICK_PAREN_RE = new RegExp(PICK_PAREN, 'i');
const RECOMMENDED_LEAD_RE = /\b(?:recommended|bot'?s pick)\b/i;

function splitSections(body: string) {
  const out: Partial<Record<SectionName, string[]>> = {};
  const preamble: string[] = [];
  let current: SectionName | null = null;
  for (const line of body.replace(/\r\n?/g, '\n').split('\n')) {
    const h = line.match(HEADING_RE);
    const inl = h ? null : line.match(INLINE_RE);
    const m = h ?? inl;
    if (m) {
      current = SECTION_ALIASES[m[1].toLowerCase()];
      (out[current] ??= []);
      const content = inl ? [inl[2], inl[3]].filter((x) => x && x.trim()).join(' ') : '';
      if (content.trim()) out[current]!.push(content);
      continue;
    }
    if (/^\s*#{1,6}\s+\S/.test(line)) {
      // Unknown heading: ends the current section; keep it as context.
      current = null;
      preamble.push(line);
      continue;
    }
    if (current) out[current]!.push(line);
    else preamble.push(line);
  }
  const join = (l?: string[]) => (l ? l.join('\n').trim() : undefined);
  return {
    context: [join(out.context), preamble.join('\n').trim()].filter(Boolean).join('\n\n'),
    options: join(out.options),
    default: join(out.default) || undefined,
    unblocks: join(out.unblocks) || undefined,
  };
}

const stripBold = (s: string) => s.replace(/\*\*/g, '').replace(/__/g, '');

/** Short, button-sized label from an option's text. */
function makeLabel(raw: string): string {
  // Prefer the bold lead-in when the bot wrote one: "**Do X.** details".
  const bold = raw.match(/^\s*\*\*(.+?)\*\*/);
  let text = stripBold(bold ? bold[1] : raw).trim();
  // Drop a leading "(pick)" / "(pick: reason)" marker and separators.
  text = text.replace(new RegExp(`^${PICK_PAREN}\\s*[:.\\-—]?\\s*`, 'i'), '');
  text = text.replace(/^[:.\-—)\s]+/, '');
  // Inline style "Merge as is (pick: reason)": keep the part before the marker.
  const marker = text.search(PICK_PAREN_RE);
  if (marker > 0) text = text.slice(0, marker);
  // First sentence is enough for a button.
  const sentence = text.match(/^(.+?[.!?])(\s|$)/);
  if (sentence && sentence[1].length >= 8) text = sentence[1];
  text = text.trim().replace(/[.;:,]$/, '');
  return text.length > 140 ? `${text.slice(0, 137).trimEnd()}…` : text;
}

function toOption(key: string, raw: string): AskOption {
  // A pick marker in parentheses anywhere in the option, or the words
  // "recommended" / "Bot's pick" right at the start.
  const recommended = PICK_PAREN_RE.test(raw) || RECOMMENDED_LEAD_RE.test(raw.slice(0, 40));
  const detail = stripBold(raw).trim();
  const label = makeLabel(raw) || key;
  return { key, label, detail: detail && detail !== label ? detail : undefined, ...(recommended ? { recommended } : {}) };
}

const KEY_WORDS = ['approve', 'deny', 'yes', 'no', 'reject', 'accept'];

/** "- **A (pick): ...**" / "- A: ..." / "1. ..." bullet lists. */
function parseBulletOptions(text: string): AskOption[] {
  const items: string[] = [];
  let open = false; // a blank line or unindented prose ends the current item
  for (const line of text.split('\n')) {
    const b = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (b) {
      items.push(b[1]);
      open = true;
    } else if (!line.trim()) open = false;
    else if (open && items.length) items[items.length - 1] += ` ${line.trim()}`;
  }
  const opts: AskOption[] = [];
  for (const item of items) {
    const plain = item.replace(/^\*\*/, '');
    const letter = plain.match(/^([A-Z])(?=[\s:.)(—-]|\*\*)/);
    const word = plain.match(new RegExp(`^(${KEY_WORDS.join('|')})\\b`, 'i'));
    if (letter) {
      const rest = item.replace(/^(\*\*)?[A-Z]\s*/, '$1');
      opts.push(toOption(letter[1], rest));
    } else if (word) {
      opts.push(toOption(word[1][0].toUpperCase() + word[1].slice(1).toLowerCase(), item.replace(/^(\*\*)?\w+\s*/, '$1')));
    }
  }
  return opts;
}

/** "A Merge as is (pick: ...). B Request changes. C Close it." on one line. */
function parseInlineOptions(text: string): AskOption[] {
  const flat = text.replace(/\s+/g, ' ').trim();
  const starts: { key: string; at: number; body: number }[] = [];
  let from = 0;
  for (let code = 65; code < 65 + 8; code++) {
    const key = String.fromCharCode(code);
    const re = new RegExp(`(?:^|[.;)]\\s+|\\s)(?:\\*\\*)?${key}(?:\\*\\*)?(?:[:.)]\\s*|\\s+)(?=\\S)`, 'g');
    re.lastIndex = from;
    const m = re.exec(flat);
    if (!m || (starts.length === 0 && m.index > 2)) break;
    starts.push({ key, at: m.index, body: m.index + m[0].length });
    from = m.index + m[0].length;
  }
  return starts.map((s, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].at : flat.length;
    return toOption(s.key, flat.slice(s.body, end).trim().replace(/[.;]$/, ''));
  });
}

export function parseAsk(body: string | null | undefined): ParsedAsk {
  const src = (body ?? '').trim();
  const s = splitSections(src);
  let options: AskOption[] = [];
  if (s.options) {
    options = parseBulletOptions(s.options);
    if (options.length < 2) options = parseInlineOptions(s.options);
  }
  // Duplicate keys mean we mis-split; fall back rather than guess.
  const keys = new Set(options.map((o) => o.key.toLowerCase()));
  const parsed = options.length >= 2 && keys.size === options.length;
  return {
    parsed,
    context: s.context || src,
    options: parsed ? options : FALLBACK_OPTIONS,
    default: s.default,
    unblocks: s.unblocks,
  };
}
