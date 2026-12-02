import { NextRequest } from 'next/server';
import { normalizeAnswers } from '@/lib/hq/answer';
import { etStamp, recordAnswer } from '@/lib/hq/github';
import { UNAUTHORIZED, isOwnerRequest, json, sameOrigin } from '@/lib/hq/guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Batch submit. A picked option is commented and needs-jonto is removed.
// A note with no option (or key "comment") is commented and every label stays.
// Never merges, deploys, closes, or touches any other label.
export async function POST(req: NextRequest) {
  if (!isOwnerRequest(req)) return json(UNAUTHORIZED, 401);
  if (!sameOrigin(req)) return json({ error: 'bad origin' }, 403);

  let answers;
  try {
    answers = normalizeAnswers(await req.json());
  } catch {
    return json({ error: 'bad request' }, 400);
  }
  if (!answers) return json({ error: 'bad request' }, 400);

  const when = etStamp();
  // Sequential on purpose: GitHub discourages concurrent content-creating calls.
  const results = [];
  for (const a of answers) results.push(await recordAnswer(a, when));
  return json({ results });
}
