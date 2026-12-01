import type { Metadata, Viewport } from 'next';

// Private area. Not linked from any public page; never indexed or cached.
export const metadata: Metadata = {
  title: 'HQ',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#09090b' };

export const dynamic = 'force-dynamic';

export default function HqLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-zinc-950 text-zinc-100">{children}</div>;
}
