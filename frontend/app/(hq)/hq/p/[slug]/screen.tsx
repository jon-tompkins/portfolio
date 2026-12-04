import type { ReactNode } from 'react';
import { GateFor } from '../../Gate';
import { HqHeader } from '../../HqHeader';
import { SUITE_BOTS } from '../../office/drawing';
import { OWNER_LOGIN } from '@/lib/hq/config';
import { hqAccess } from '@/lib/hq/gate';
import { OFFICE_ROOMS } from '@/lib/hq/office';
import { CARD_REPO, fetchProject, findProject, holderOf, httpsUrl, projectSlug, xProfile, type ProjectView } from '@/lib/hq/projects';

const HOLDER_ORDER = ['Jonto', 'Bob', 'Benji', 'Claude', 'Grok QA'];

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="text-sky-300 underline-offset-2 hover:underline">
      {children}
    </a>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="min-w-0 break-words text-right">{children}</dd>
    </div>
  );
}

function Issues({ issues, repo }: { issues: ProjectView['issues']; repo: string }) {
  if (!issues) return <p className="text-sm text-amber-300">This token cannot read the repo, so issues are unknown, not zero.</p>;
  if (!issues.length) return <p className="text-sm text-zinc-400">No open issues.</p>;
  const groups = new Map<string, typeof issues>();
  for (const issue of issues) {
    const who = holderOf(issue.labels, issue.assignees);
    groups.set(who, [...(groups.get(who) ?? []), issue]);
  }
  const rank = (who: string) => {
    const i = HOLDER_ORDER.indexOf(who);
    return i >= 0 ? i : who === 'Unassigned' ? 99 : 50;
  };
  return (
    <div className="space-y-4">
      {[...groups].sort(([a], [b]) => rank(a) - rank(b)).map(([who, list]) => (
        <div key={who}>
          <h3 className="mb-1 text-sm font-medium">
            {who} <span className="text-zinc-500">{list.length}</span>
          </h3>
          <ul className="divide-y divide-zinc-800">
            {list.map((issue) => (
              <li key={issue.number} className="py-1.5 text-sm">
                <Ext href={issue.url}>#{issue.number}</Ext> {issue.title.replace(/^\s*\[[^\]]{1,40}\]\s*/, '')}
                {who === 'Jonto' ? (
                  <a
                    href={`/hq#${encodeURIComponent(`${repo}#${issue.number}`)}`}
                    className="ml-2 whitespace-nowrap rounded-full border border-amber-700 px-2 py-0.5 text-xs text-amber-300 hover:bg-amber-950"
                  >
                    Answer in inbox
                  </a>
                ) : null}
                {issue.labels.includes('in-progress') ? (
                  <span className="ml-2 rounded-full bg-emerald-900 px-2 py-0.5 text-xs text-emerald-200">in progress</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Same gate as /hq. Logged-out visitors get the password form for any slug, real or not. */
export async function renderProject({ slug, cookie, auth }: { slug: string; cookie?: string; auth?: string }) {
  const access = hqAccess(cookie, auth);
  if (access.status !== 'owner') return <GateFor access={access} />;

  const meta = findProject(slug);
  let view: ProjectView | null = null;
  let error: string | null = null;
  if (meta) {
    try {
      view = await fetchProject(meta);
    } catch (e) {
      error = (e as Error).message || 'Could not load GitHub.';
    }
  }
  const card = view?.card;
  const live = httpsUrl(card?.live);
  const x = xProfile(card?.x);
  const missing = <span className="text-zinc-500">{view?.cards === 'visible' ? 'not set' : 'unknown'}</span>;
  const bots = meta ? SUITE_BOTS[meta.id] ?? [] : [];

  return (
    <div>
      <HqHeader title={meta?.name ?? 'No such project'} subtitle={card?.status ?? `signed in as ${access.login}`} current="project" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        <a href="/hq/office" className="text-xs text-zinc-400 hover:text-zinc-200">
          ← All projects
        </a>
        {error ? <p className="text-sm text-amber-300">{error}</p> : null}
        {view?.cards === 'unknown' ? (
          <p className="text-sm text-amber-300">HQ_GITHUB_TOKEN cannot read {CARD_REPO}, where north stars and KPIs are kept.</p>
        ) : null}
        {meta ? (
          <>
            <Panel title="North star">
              <p className="whitespace-pre-wrap text-lg leading-snug">{card?.northStar ?? missing}</p>
            </Panel>
            <Panel title="KPIs">
              {card?.kpis.length ? (
                <ul className="divide-y divide-zinc-800">
                  {card.kpis.map((kpi) => (
                    <li key={kpi.name} className="flex flex-wrap justify-between gap-x-4 py-1.5 text-sm">
                      <span>{kpi.name}</span>
                      <span className="text-zinc-400">
                        {kpi.now ?? 'not tracked yet'}
                        {kpi.target ? ` · target ${kpi.target}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm">{missing}</p>
              )}
            </Panel>
            <Panel title="Who and where">
              <dl>
                <Fact label="Bob or Benji">{card?.owner ?? missing}</Fact>
                <Fact label="Grok agents">{bots.length ? bots.map((bot) => `${bot.name} (${bot.role})`).join(', ') : 'none listed'}</Fact>
                <Fact label="Live">{live ? <Ext href={live}>{new URL(live).host}</Ext> : card?.live ?? missing}</Fact>
                <Fact label="Code">
                  <Ext href={`https://github.com/${OWNER_LOGIN}/${meta.repo}`}>{`${OWNER_LOGIN}/${meta.repo}`}</Ext>
                </Fact>
                <Fact label="X">{x ? <Ext href={x}>{card?.x}</Ext> : card?.x ?? missing}</Fact>
              </dl>
            </Panel>
            {card?.notes ? (
              <Panel title="Notes">
                <p className="whitespace-pre-wrap text-sm text-zinc-300">{card.notes}</p>
              </Panel>
            ) : null}
            <Panel title="Open issues, by who has the next move">
              <Issues issues={view?.issues ?? null} repo={meta.repo} />
            </Panel>
            {card ? (
              <p className="text-xs text-zinc-500">
                <Ext href={card.url}>Edit this project card</Ext> · updated {card.updatedAt.slice(0, 10)}
              </p>
            ) : null}
          </>
        ) : (
          <Panel title="Projects">
            <p className="mb-2 text-sm text-zinc-400">There is no project at this address. Pick one:</p>
            <ul className="space-y-1 text-sm">
              {OFFICE_ROOMS.map((room) => (
                <li key={room.id}>
                  <a href={`/hq/p/${projectSlug(room.repo)}`} className="text-sky-300 underline-offset-2 hover:underline">
                    {room.name}
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </main>
    </div>
  );
}
