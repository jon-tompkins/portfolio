// Shared HQ types. Safe to import from client components (types only).

export type AskOption = {
  key: string;
  label: string;
  detail?: string;
  recommended?: boolean;
};

export type ParsedAsk = {
  context: string;
  options: AskOption[];
  default?: string;
  unblocks?: string;
  /** false when the body could not be turned into option buttons. */
  parsed: boolean;
};

export type AskComment = { author: string; createdAt: string; body: string };

export type Ask = ParsedAsk & {
  id: string; // "<repo>#<number>"
  repo: string;
  number: number;
  url: string;
  title: string;
  project: string;
  body: string;
  updatedAt: string;
  recentComments: AskComment[];
};

/** `key` omitted, blank, or `comment` with a note is a comment. A real option key is a decision. */
export type AnswerInput = { id: string; key?: string; note?: string };

export type AnswerStatus = 'recorded' | 'already_answered' | 'commented' | 'failed';

export type AnswerResult = { id: string; status: AnswerStatus; message: string; url?: string };
