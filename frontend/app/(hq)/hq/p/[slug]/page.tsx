import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/lib/hq/config';
import { renderProject } from './screen';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

// Generic on purpose: metadata renders before the password gate.
export const metadata: Metadata = {
  title: 'HQ project',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ auth?: string }>;
}) {
  const { slug } = await params;
  const { auth } = await searchParams;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  return renderProject({ slug, cookie, auth });
}
