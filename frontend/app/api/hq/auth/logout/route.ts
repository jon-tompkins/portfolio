import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE_HEADERS, SESSION_COOKIE } from '@/lib/hq/config';

export const dynamic = 'force-dynamic';

export function POST(req: NextRequest) {
  const res = NextResponse.redirect(`${req.nextUrl.origin}/hq`, { status: 303, headers: NO_STORE_HEADERS });
  res.cookies.delete({ name: SESSION_COOKIE, path: '/' });
  return res;
}
