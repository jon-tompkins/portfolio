import type { CSSProperties } from 'react';
import { HqHeader } from '../HqHeader';
import { GRID_CSS } from './grid-css';
import { CLAUDE, EGG, HOT, LAD, QUIET, SUITE_BOTS } from './drawing';
import { OFFICE_ROOMS, type Count, type OfficeIssue, type OfficeRoom, type OfficeSnapshot, type RoomId } from '@/lib/hq/office';
import { projectSlug, type ProjectCard } from '@/lib/hq/projects';

const ROOM_COLOR: Record<RoomId, string> = {
  sd: '#37e0c8',
  mj: '#6f9bff',
  yt: '#ffd24a',
  box: '#ff9a5c',
  tr: '#ff6f91',
  gu: '#8fe36b',
};

const fmt = (count: Count) => (count === null ? 'unknown' : String(count));

/** Outline figure behind a desk. The shape is decoration; only a dev terminal's lit screen means something. */
function Agent({ name, role, kind = 'grok', on = false }: { name: string; role?: string; kind?: 'grok' | 'dev'; on?: boolean }) {
  return (
    <div className={`agent ${kind}${on ? ' on' : ''}`}>
      <svg viewBox="0 0 52 56" aria-hidden="true">
        {kind === 'dev' ? <path d="M26 8V3M23 3h6" /> : null}
        {kind === 'dev' ? <rect x="18" y="8" width="16" height="13" rx="2" /> : <circle cx="26" cy="14" r="7.5" />}
        <path d="M21 14h10" />
        <path d="M14 40v-8l6-7h12l6 7v8" />
        <path d="M3 40h46M8 40v13M44 40v13" />
        <rect className="screen" x="20" y="31" width="12" height="7" rx="1" />
      </svg>
      {name}
      {role ? <small>{role}</small> : null}
    </div>
  );
}

function Signal({ kind, label, count }: { kind: string; label: string; count: number }) {
  return (
    <span className={count ? `${kind} lit` : 'zero'}>
      {Array.from({ length: Math.min(count, 5) || 1 }, (_, i) => (
        <i key={i} />
      ))}
      {`${label} ${count}`}
    </span>
  );
}

function Signals({ room }: { room: OfficeRoom | undefined }) {
  if (!room || room.needs === null) return <div className="signals">GitHub unknown</div>;
  return (
    <div className="signals">
      <Signal kind="need" label="needs Jonto" count={room.needs} />
      <Signal kind="queue" label="queued" count={room.queued ?? 0} />
      <Signal kind="wip" label="in progress" count={room.wip ?? 0} />
      <Signal kind="back" label="back for QA" count={room.back ?? 0} />
    </div>
  );
}

function Room({
  meta,
  room,
  card,
  cardsKnown,
}: {
  meta: (typeof OFFICE_ROOMS)[number];
  room: OfficeRoom | undefined;
  card: ProjectCard | undefined;
  cardsKnown: boolean;
}) {
  const hold = /^(on hold|paused)\b/i.test(card?.status ?? '');
  return (
    <article className={`card room${hold ? ' hold' : ''}`} data-room={meta.id} style={hold ? undefined : ({ '--c': ROOM_COLOR[meta.id] } as CSSProperties)}>
      <div className="top">
        <h2>
          <a href={`/hq/p/${projectSlug(meta.repo)}`}>{meta.name}</a>
        </h2>
        {card?.status ? <span className="badge">{card.status}</span> : null}
      </div>
      <p className="star">{card?.northStar ?? (cardsKnown ? 'No north star yet' : 'Project card unknown')}</p>
      <div className="crew">
        {card?.owner ? <Agent name={card.owner} role="Owner" kind="dev" on={Boolean(room?.wip)} /> : null}
        {(SUITE_BOTS[meta.id] ?? []).map((bot) => (
          <Agent key={bot.id} name={bot.name} role={bot.role} />
        ))}
      </div>
      <Signals room={room} />
    </article>
  );
}

function collect(snapshot: OfficeSnapshot | null, key: 'queuedIssues' | 'wipIssues' | 'backIssues' | 'needsIssues'): OfficeIssue[] {
  if (!snapshot) return [];
  return [...Object.values(snapshot.rooms), ...snapshot.extras]
    .flatMap((part) => part[key])
    .sort((a, b) => a.repo.localeCompare(b.repo) || a.number - b.number);
}

function Lane({ title, color, count, issues }: { title: string; color: string; count: Count; issues: OfficeIssue[] }) {
  return (
    <section className="card" style={{ '--c': color } as CSSProperties}>
      <h3>
        {title} · {fmt(count)}
      </h3>
      {issues.length ? (
        <ul>
          {issues.map((issue) => (
            <li key={`${issue.repo}#${issue.number}`}>
              <a href={issue.url} target="_blank" rel="noreferrer noopener">
                {issue.repo} #{issue.number}
              </a>
              {issue.labels.includes('bob') ? ' · Bob' : null} {issue.title}
            </li>
          ))}
        </ul>
      ) : null}
      {count === null ? <p className="dim">Some repos are unseen. Unknown is not zero.</p> : count === 0 ? <p className="dim">Nothing here.</p> : null}
    </section>
  );
}

export default function OfficeFloor({
  login,
  snapshot,
  cards,
  error,
}: {
  login: string;
  snapshot: OfficeSnapshot | null;
  cards: Map<string, ProjectCard> | null;
  error: string | null;
}) {
  const totals = snapshot?.totals ?? { needs: null, queued: null, wip: null, back: null };
  return (
    <div>
      <HqHeader title="HQ office" subtitle={`signed in as ${login}`} current="office" wide />
      <main className="grid-office" data-floor="office">
        <style>{GRID_CSS}</style>
        <div className="wrap">
          {error ? <p className="err">{error}</p> : null}
          <div className="stats">
            <a className="stat" href="/hq" data-total="needs">
              <b>{fmt(totals.needs)}</b> waiting on you
            </a>
            <div className="stat" data-total="queued">
              <b>{fmt(totals.queued)}</b> queued
            </div>
            <div className="stat" data-total="wip">
              <b>{fmt(totals.wip)}</b> in progress
            </div>
            <div className="stat" data-total="back">
              <b>{fmt(totals.back)}</b> back for QA
            </div>
          </div>

          <div className="rooms">
            {OFFICE_ROOMS.map((meta) => (
              <Room
                key={meta.id}
                meta={meta}
                room={snapshot?.rooms[meta.id]}
                card={cards?.get(projectSlug(meta.repo))}
                cardsKnown={Boolean(cards)}
              />
            ))}
          </div>

          <div className="lanes">
            <Lane title="Needs Jonto" color="var(--am)" count={totals.needs} issues={collect(snapshot, 'needsIssues')} />
            <Lane title="Queued" color="var(--cy)" count={totals.queued} issues={collect(snapshot, 'queuedIssues')} />
            <Lane title="In progress" color="var(--gr)" count={totals.wip} issues={collect(snapshot, 'wipIssues')} />
            <Lane title="Back for QA" color="var(--vi)" count={totals.back} issues={collect(snapshot, 'backIssues')} />
          </div>

          <section className="card">
            <h3>Open floor · shared, ops and personal agents</h3>
            <div className="crew">
              <Agent name={CLAUDE.name} role={CLAUDE.role} kind="dev" />
              {[EGG, LAD, ...HOT].map((bot) => (
                <Agent key={bot.id} name={bot.name} role={bot.role} />
              ))}
              {QUIET.map((bot) => (
                <Agent key={bot.name} name={bot.name} role="Quiet corner" />
              ))}
            </div>
          </section>

          {snapshot?.extras.length ? (
            <section className="card">
              <h3>Other repos, needs Jonto</h3>
              <div className="more">
                {snapshot.extras.map((extra) => (
                  <span key={extra.repo}>
                    {extra.repo} <b>{fmt(extra.needs)}</b>
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          <p className="dim">
            {`Counts loaded ${snapshot?.fetchedAt || 'this request'} from GitHub labels: needs-jonto, claude, bob, in-progress, grok. `}
            An owner&apos;s green screen means that project has an issue labeled in-progress, whoever is working on it. Dashed grey means on
            hold. Agent figures are not live activity.
            {snapshot && !snapshot.countsReliable ? ' Search did not finish, so counts are unknown, not zero.' : ''}
            {snapshot?.unseenRepos.length ? ` Unseen by this token (unknown, not zero): ${snapshot.unseenRepos.join(', ')}.` : ''}
          </p>
        </div>
      </main>
    </div>
  );
}
