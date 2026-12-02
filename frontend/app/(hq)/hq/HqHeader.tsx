export function HqHeader({
  title,
  subtitle,
  current,
  wide = false,
  titleTag = 'h1',
}: {
  title: string;
  subtitle: string;
  current: 'inbox' | 'office' | 'project';
  wide?: boolean;
  titleTag?: 'h1' | 'p';
}) {
  const Title = titleTag;
  const tab = (id: 'inbox' | 'office', href: string, label: string) => {
    const on = current === id;
    return (
      <a
        href={href}
        aria-current={on ? 'page' : undefined}
        className={
          on
            ? 'rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950'
            : 'rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-900'
        }
      >
        {label}
      </a>
    );
  };
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-900 bg-zinc-950/90 backdrop-blur">
      <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${wide ? 'w-full' : 'mx-auto max-w-3xl'}`}>
        <div className="min-w-0">
          <Title className="text-lg font-semibold tracking-tight">{title}</Title>
          <p className="text-xs text-zinc-500">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="HQ" className="flex items-center gap-1">
            {tab('inbox', '/hq', 'Inbox')}
            {tab('office', '/hq/office', 'Office')}
          </nav>
          <a
            href={current === 'inbox' ? '/hq' : current === 'office' ? '/hq/office' : ''}
            className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs hover:bg-zinc-900"
          >
            Reload
          </a>
          <form action="/api/hq/auth/logout" method="post">
            <button className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs hover:bg-zinc-900">Sign out</button>
          </form>
        </div>
      </div>
    </header>
  );
}
