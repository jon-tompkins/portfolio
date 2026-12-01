import { NextRequest } from 'next/server';
import { etStamp, recordAnswer } from '@/lib/hq/github';
import { UNAUTHORIZED, isOwnerRequest, json, sameOrigin } from '@/lib/hq/guard';
import type { AnswerInput } from '@/lib/hq/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Batch submit. Each answer: comment the decision, remove needs-jonto.
// Never merges, deploys, closes, or touches any other label.
export async function POST(req: NextRequest) {
  if (!isOwnerRequest(req)) return json(UNAUTHORIZED, 401);
  if (!sameOrigin(req)) return json({ error: 'bad origin' }, 403);

  let answers: AnswerInput[];
  try {
    const body = (await req.json()) as { answers?: unknown };
    if (!Array.isArray(body.answers)) throw new Error();
    answers = body.answers
      .filter((a): a is AnswerInput => Boolean(a) && typeof a.id === 'string' && typeof a.key === 'string')
      .slice(0, 100);
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  const when = etStamp();
  // Sequential on purpose: GitHub discourages concurrent content-creating calls.
  const results = [];
  for (const a of answers) results.push(await recordAnswer(a, when));
  return json({ results });
}
