import { NextResponse, type NextRequest } from 'next/server';
import { HQ_PRIVATE_HEADERS, HQ_SESSION_COOKIE } from '@/lib/hq/config';
import { isSameOrigin } from '@/lib/hq/http';

export const dynamic = 'force-dynamic';

export function POST(req: NextRequest) {
  const res = NextResponse.redirect(`${req.nextUrl.origin}/hq`, { status: 303, headers: HQ_PRIVATE_HEADERS });
  if (isSameOrigin(req)) res.cookies.delete({ name: HQ_SESSION_COOKIE, path: '/' });
  return res;
}
