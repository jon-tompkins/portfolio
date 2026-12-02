import type { CSSProperties } from 'react';
import { HqHeader } from '../HqHeader';
import { ProjectGrid } from './ProjectGrid';
import { projectSlug, type ProjectCard } from '@/lib/hq/projects';
import { OFFICE_CSS } from './floor-css';
import { CLAUDE, EGG, HALL_WALKERS, HOT, LAD, QUIET, SUITE_BOTS, type DrawingBot } from './drawing';
import { OFFICE_ROOMS, type Count, type OfficeIssue, type OfficeRoom, type OfficeSnapshot, type RoomId } from '@/lib/hq/office';

function fmt(count: Count): string {
  return count === null ? 'unknown' : String(count);
}

function unknownRoom(id: RoomId): OfficeRoom {
  const meta = OFFICE_ROOMS.find((room) => room.id === id)!;
  return {
    ...meta,
    access: 'unknown',
    needs: null,
    queued: null,
    wip: null,
    back: null,
    needsIssues: [],
    queuedIssues: [],
    wipIssues: [],
    backIssues: [],
    health: 'unknown',
    state: 'GitHub counts unknown',
  };
}

function Sprite({ bot }: { bot: DrawingBot }) {
  const style = { '--shirt': bot.shirt, '--hair': bot.hair, '--skin': bot.skin } as CSSProperties;
  return (
    <div className={`bot ${bot.pose}`}>
      <div className="sprite" style={style}>
        {bot.pose === 'paused' || bot.pose === 'idle' ? <div className="bubble zzz">zzz</div> : null}
        {bot.pose === 'quiet' ? <div className="bubble zzz">…</div> : null}
        {bot.pose === 'waiting' ? <div className="bubble wait">wait</div> : null}
        {bot.cap ? <i className="cap" style={{ '--cap': bot.cap } as CSSProperties} /> : null}
        <div className={`hair ${bot.hairStyle || 'short'}`} />
        <div className={`head ${bot.hairStyle === 'egg' ? 'egg' : ''}`}>
          <i className="eye l" />
          <i className="eye r" />
          {bot.glasses ? <i className="glasses" /> : null}
        </div>
        <div className="arm l" />
        <div className="arm r" />
        <div className="body" />
        <div className="legs">
          <i className="leg l" />
          <i className="leg r" />
        </div>
      </div>
    </div>
  );
}

function Station({ bot }: { bot: DrawingBot }) {
  const away = bot.pose === 'walk';
  return (
    <div className={`station ${away ? 'away' : bot.pose}`} id={bot.id}>
      <div className="desk">
        <div className="monitor">
          <div className="screen" />
        </div>
      </div>
      <div className="chair" />
      {away ? <div className="empty-chair-note">away</div> : <Sprite bot={bot} />}
      <div className="nametag">
        {bot.name}
        <span className="role">{bot.role}</span>
      </div>
    </div>
  );
}

function Plant({ style }: { style?: CSSProperties }) {
  return (
    <div className="plant" style={style}>
      <div className="leaves">
        <i />
        <i />
      </div>
      <div className="pot" />
    </div>
  );
}

function RoomPills({ room }: { room: OfficeRoom }) {
  if (room.needs === null) return <span className="pill muted">GitHub unknown</span>;
  return (
    <>
      <span className={room.needs ? 'pill need' : 'pill muted'}>needs Jonto {room.needs}</span>
      {room.queued ? <span className="pill claude">queued {room.queued}</span> : null}
      {room.wip ? <span className="pill claude">in progress {room.wip}</span> : null}
      {room.back ? <span className="pill qa">back for QA {room.back}</span> : null}
      {!room.queued && !room.wip && !room.back ? <span className="pill muted">nothing queued</span> : null}
    </>
  );
}

function Suite({ room }: { room: OfficeRoom }) {
  const bots = SUITE_BOTS[room.id] || [];
  return (
    <article className="room glass" id={room.id} data-room={room.id}>
      <div className="plate">
        <div>
          <h2>
            <i className={`health ${room.health}`} />
            <span className="suite-no">Suite {room.no}</span>{' '}
            <a href={`/hq/p/${projectSlug(room.repo)}`}>{room.name}</a>
          </h2>
          <div className="state">{room.state}</div>
        </div>
        <div className="metrics">
          <RoomPills room={room} />
        </div>
      </div>
      <div className="desks">
        {bots.map((bot) => (
          <Station key={bot.id} bot={bot} />
        ))}
      </div>
      <div className="door s" />
    </article>
  );
}

function Ticket({ issue, kind }: { issue: OfficeIssue; kind?: 'back' }) {
  return (
    <div className={kind === 'back' ? 'ticket back' : 'ticket'}>
      <a href={issue.url} target="_blank" rel="noreferrer noopener">
        {issue.repo} #{issue.number}
      </a>
      {issue.labels.includes('bob') ? ' · Bob' : null}
      <br />
      {issue.title}
    </div>
  );
}

function collect(snapshot: OfficeSnapshot, key: 'queuedIssues' | 'wipIssues' | 'backIssues' | 'needsIssues'): OfficeIssue[] {
  return [...OFFICE_ROOMS.flatMap((room) => snapshot.rooms[room.id][key]), ...snapshot.extras.flatMap((extra) => extra[key])].sort(
    (a, b) => a.repo.localeCompare(b.repo) || a.number - b.number,
  );
}

function mailSlots(snapshot: OfficeSnapshot | null): { label: string; count: Count }[] {
  const main: RoomId[] = ['sd', 'mj', 'yt', 'tr'];
  const slots = main.map((id) => {
    const room = snapshot?.rooms[id] ?? unknownRoom(id);
    return { label: room.name, count: room.needs };
  });
  if (!snapshot) return slots;
  for (const id of ['box', 'gu'] as const) {
    const room = snapshot.rooms[id];
    if (room.needs === null || (room.needs ?? 0) > 0) slots.push({ label: room.name, count: room.needs });
  }
  for (const extra of snapshot.extras) {
    if (extra.needs === null || (extra.needs ?? 0) > 0) slots.push({ label: extra.repo, count: extra.needs });
  }
  return slots;
}

function visibleNeeds(snapshot: OfficeSnapshot | null): number | null {
  if (!snapshot) return null;
  const counts = OFFICE_ROOMS.map((room) => snapshot.rooms[room.id].needs).concat(snapshot.extras.map((extra) => extra.needs));
  const known = counts.filter((count): count is number => count !== null);
  if (!known.length) return null;
  return known.reduce((total, count) => total + count, 0);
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
  const rooms = (id: RoomId) => snapshot?.rooms[id] ?? unknownRoom(id);
  const knownNeeds = visibleNeeds(snapshot);
  const jontoHealth: OfficeRoom['health'] =
    totals.needs === null ? (knownNeeds && knownNeeds > 0 ? 'amber' : 'unknown') : totals.needs > 0 ? 'amber' : 'green';
  const jontoState =
    totals.needs === null
      ? knownNeeds && knownNeeds > 0
        ? `Waiting on you · ${knownNeeds} needs-jonto in visible repos`
        : 'GitHub counts unknown'
      : totals.needs > 0
        ? `Waiting on you · ${totals.needs} needs-jonto`
        : 'No open needs-jonto';
  const queued = snapshot ? collect(snapshot, 'queuedIssues') : [];
  const wip = snapshot ? collect(snapshot, 'wipIssues') : [];
  const back = snapshot ? collect(snapshot, 'backIssues') : [];
  const needs = snapshot ? collect(snapshot, 'needsIssues') : [];
  const backByRepo = new Map<string, OfficeIssue[]>();
  for (const issue of back) {
    const list = backByRepo.get(issue.repo) ?? [];
    list.push(issue);
    backByRepo.set(issue.repo, list);
  }
  const slots = mailSlots(snapshot);
  const when = snapshot?.fetchedAt || 'this request';

  return (
    <div>
      <HqHeader title="HQ office" subtitle={`signed in as ${login}`} current="office" wide titleTag="p" />
      <ProjectGrid snapshot={snapshot} cards={cards} />
      <div className="hq-office-scroll">
        <div className="hq-office" data-floor="office">
          <style>{OFFICE_CSS}</style>
          <div className="stage">
            <header>
              <div className="title-block">
                <h1>
                  Jonto HQ <span>Floor 1 · Member offices</span>
                </h1>
                <p>
                  Issue counts loaded {when} from GitHub: open issues, not pull requests, labeled needs-jonto, claude, bob, in-progress, or grok
                  for jon-tompkins.
                  {snapshot && !snapshot.countsReliable ? ' Search did not finish, so counts are unknown, not zero.' : ''}
                  {snapshot && snapshot.unseenRepos.length
                    ? ` Unseen by this token (unknown, not zero): ${snapshot.unseenRepos.join(', ')}.`
                    : ''}
                  {!snapshot ? ' GitHub could not be read, so every count is unknown, not zero.' : ''} People, poses, and hallway
                  figures are a floor drawing, not live activity.
                </p>
              </div>
              <div className="ticker">
                <div className="stat" data-total="needs">
                  <b>{fmt(totals.needs)}</b> needs-jonto open
                </div>
                <div className="stat" data-total="queued">
                  <b>{fmt(totals.queued)}</b> queued · <b>{fmt(totals.wip)}</b> in progress
                </div>
                <div className="stat" data-total="back">
                  <b>{fmt(totals.back)}</b> back for QA
                </div>
              </div>
            </header>
            {error ? <p className="floor-error">{error}</p> : null}

            <div className="floor" id="floor">
              <div className="windows" />
              <div className="corridor" id="corridor">
                <div className="runner" />
              </div>
              <Plant style={{ left: 686, top: 548 }} />
              <Plant style={{ left: 1088, top: 548 }} />
              <Plant style={{ left: 1488, top: 548 }} />
              <Plant style={{ left: 1788, top: 548 }} />

              <article className="room glass" id="jonto">
                <div className="plate">
                  <div>
                    <h2>
                      <i className={`health ${jontoHealth}`} />
                      <span className="suite-no">Corner</span> Jonto
                    </h2>
                    <div className="state">{jontoState}</div>
                  </div>
                  <div className="metrics">
                    <span className={totals.needs ? 'pill need' : 'pill muted'}>
                      {totals.needs === null ? 'needs-jonto unknown' : `${totals.needs} needs-jonto`}
                    </span>
                  </div>
                </div>
                <div className="jonto-inner">
                  <div className="jonto-desk-wrap">
                    <div className="founder-desk">
                      <div className="monitor">
                        <div className="screen" />
                      </div>
                      <div className="stack">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <div className="count" aria-label={totals.needs === null ? 'unknown' : undefined}>
                          {totals.needs === null ? '?' : totals.needs}
                        </div>
                      </div>
                    </div>
                    <div className="stack-legend">
                      Inbox on the desk
                      <br />
                      {totals.needs === null ? 'GitHub counts unknown' : `${totals.needs} needs-jonto`}
                    </div>
                    <div className="station" id="jonto-self" style={{ left: 70, top: 70, transform: 'scale(1.15)', transformOrigin: 'bottom center' }}>
                      <div className="chair" />
                      <div className="bot">
                        <div className="sprite" style={{ '--shirt': '#2c241c', '--hair': '#1a120c', '--skin': '#e8b888' } as CSSProperties}>
                          <div className="hair short" />
                          <div className="head">
                            <i className="eye l" />
                            <i className="eye r" />
                          </div>
                          <div className="arm l" />
                          <div className="arm r" />
                          <div className="body" />
                          <div className="legs">
                            <i className="leg l" />
                            <i className="leg r" />
                          </div>
                        </div>
                      </div>
                      <div className="nametag">
                        Jonto
                        <span className="role">Founder</span>
                      </div>
                    </div>
                    <div className="rug" />
                  </div>
                  <div className="window-city">
                    <div className="skyline" />
                    <div className="sill">corner windows</div>
                  </div>
                </div>
                <div className="door s" style={{ left: '70%', transform: 'none' }} />
              </article>

              <article className="room glass" id="conference">
                <div className="plate">
                  <div>
                    <h2>Boardroom</h2>
                    <div className="state">Common · open</div>
                  </div>
                </div>
                <div className="tv" />
                <div className="conf-table" />
                {[50, 90, 130, 170].map((left) => (
                  <div key={`t${left}`} className="conf-chair" style={{ left, top: 50 }} />
                ))}
                {[50, 90, 130, 170].map((left) => (
                  <div key={`b${left}`} className="conf-chair" style={{ left, top: 116 }} />
                ))}
                <div className="open-tag">no meeting booked</div>
                <div className="door s" />
              </article>

              <article className="room glass" id="booths">
                <div className="plate">
                  <div>
                    <h2>Phone booths</h2>
                    <div className="state">Focus rooms</div>
                  </div>
                </div>
                <div className="booth-row">
                  {['01', '02', '03'].map((label) => (
                    <div key={label} className="booth">
                      <div className="stool" />
                      <div className="blabel">{label}</div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="room glass" id="mail">
                <div className="plate">
                  <div>
                    <h2>Mail room</h2>
                    <div className="state">needs-jonto inbox</div>
                  </div>
                  <div className="metrics">
                    <span className="pill need">{fmt(totals.needs)} open</span>
                  </div>
                </div>
                <div className="mail-body">
                  <div className="slots">
                    {slots.map((slot) => (
                      <div key={slot.label} className="slot">
                        {slot.label} <b>{slot.count === null ? 'unknown' : `×${slot.count}`}</b>
                      </div>
                    ))}
                  </div>
                  <div className="pile">
                    <em style={{ top: 6, transform: 'rotate(-8deg)' }} />
                    <em style={{ top: 16, transform: 'rotate(4deg)' }} />
                    <em style={{ top: 26, transform: 'rotate(-2deg)' }} />
                    <em style={{ top: 36, transform: 'rotate(6deg)' }} />
                    <em style={{ top: 46 }} />
                    <div className="n" aria-label={totals.needs === null ? 'unknown' : undefined}>
                      {totals.needs === null ? '?' : totals.needs}
                    </div>
                  </div>
                </div>
                <div className="door s" />
              </article>

              <article className="room glass" id="eggbot">
                <div className="plate">
                  <div>
                    <h2>
                      <i className="health unknown" />
                      dr eggbot Studio
                    </h2>
                    <div className="state">Design · hiring · new bots</div>
                  </div>
                </div>
                <div className="studio">
                  <div className="pinboard">
                    <h3>On the board</h3>
                    Floor drawing
                    <div className="card">Poses in this studio are not a live status.</div>
                  </div>
                  <div className="bench">
                    <div className="workbench" />
                    <div id="egg-bot" className="station typing" style={{ left: 54, top: 40 }}>
                      <div className="desk">
                        <div className="monitor">
                          <div className="screen" />
                        </div>
                      </div>
                      <div className="chair" />
                      <Sprite bot={EGG} />
                      <div className="nametag">
                        {EGG.name}
                        <span className="role">{EGG.role}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="door e" />
              </article>

              <article className="room glass" id="claude-bay">
                <div className="plate">
                  <div>
                    <h2>
                      <i className={`health ${totals.back === null && totals.queued === null ? 'unknown' : 'green'}`} />
                      Claude + Bob · Engineering
                    </h2>
                    <div className="state">Dev bay · shared across teams</div>
                  </div>
                  <div className="metrics">
                    <span className="pill claude">queued {fmt(totals.queued)}</span>
                    <span className="pill muted">in progress {fmt(totals.wip)}</span>
                    <span className="pill qa">back {fmt(totals.back)}</span>
                  </div>
                </div>
                <div className="bay">
                  <div className="kanban">
                    <div className="col">
                      <h3>
                        Queued <b>{fmt(totals.queued)}</b>
                      </h3>
                      {totals.queued === null ? <div className="ticket empty">Unknown. Unseen repos are not counted as zero.</div> : null}
                      {totals.queued !== null && queued.length === 0 ? <div className="ticket empty">Nothing queued</div> : null}
                      {queued.map((issue) => (
                        <Ticket key={`${issue.repo}#${issue.number}`} issue={issue} />
                      ))}
                    </div>
                    <div className="col">
                      <h3>
                        In progress <b>{fmt(totals.wip)}</b>
                      </h3>
                      {totals.wip === null ? <div className="ticket empty">Unknown. Unseen repos are not counted as zero.</div> : null}
                      {totals.wip !== null && wip.length === 0 ? <div className="ticket empty">Nothing labeled in-progress</div> : null}
                      {wip.map((issue) => (
                        <Ticket key={`${issue.repo}#${issue.number}`} issue={issue} />
                      ))}
                    </div>
                    <div className="col">
                      <h3>
                        Back for QA <b>{fmt(totals.back)}</b>
                      </h3>
                      {totals.back === null ? <div className="ticket empty">Unknown. Unseen repos are not counted as zero.</div> : null}
                      {totals.back !== null && back.length === 0 ? <div className="ticket empty">Nothing back for QA</div> : null}
                      {[...backByRepo.entries()].map(([repo, issues]) => (
                        <div key={repo} className="ticket back">
                          {repo} ×{issues.length}
                          <br />
                          {issues
                            .slice(0, 5)
                            .map((issue) => `#${issue.number}`)
                            .join(', ')}
                          {issues.length > 5 ? ` +${issues.length - 5}` : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="cart">
                    <h3>QA cart</h3>
                    {totals.back === null ? <div className="fold">unknown</div> : null}
                    {totals.back !== null && backByRepo.size === 0 ? <div className="fold">empty</div> : null}
                    {[...backByRepo.entries()].map(([repo, issues]) => (
                      <div key={repo} className="fold">
                        {repo} {issues.length}
                      </div>
                    ))}
                    <div className="fold" style={{ textAlign: 'center' }}>
                      {fmt(totals.back)} handed back
                    </div>
                    <i className="wheel a" />
                    <i className="wheel b" />
                  </div>
                  <div className="bay-desk" id="claude-station">
                    <Station bot={CLAUDE} />
                  </div>
                </div>
                <div className="door e" />
              </article>

              {OFFICE_ROOMS.map((meta) => (
                <Suite key={meta.id} room={rooms(meta.id)} />
              ))}

              <article className="room glass" id="kitchen">
                <div className="plate">
                  <div>
                    <h2>Member kitchen</h2>
                    <div className="state">Lounge · coffee · quiet corner</div>
                  </div>
                </div>
                <div className="kitchen-body">
                  <div className="counter">
                    <div className="machine" />
                    <div className="cup" />
                    <div className="fridge" />
                    <div style={{ textAlign: 'center', fontSize: 8, fontWeight: 700, marginTop: 6, letterSpacing: '.06em' }}>BAR</div>
                  </div>
                  <div className="lounge">
                    <div className="sofa">
                      <div className="sofa-back" />
                    </div>
                    <div className="minis" id="quiet-minis">
                      {QUIET.map((person) => (
                        <div key={person.name} className="mini">
                          <div className="mh" style={{ background: person.skin }}>
                            <div className="mhair" style={{ background: person.hair }} />
                          </div>
                          <div className="mb" style={{ background: person.shirt }} />
                          <div className="nm">{person.name}</div>
                        </div>
                      ))}
                    </div>
                    <div className="quiet-cap">Quiet corner</div>
                  </div>
                </div>
                <div className="door s" />
              </article>

              <article className="room glass" id="hotdesks">
                <div className="plate">
                  <div>
                    <h2>Open workspace</h2>
                    <div className="state">Hot desks · ops and personal</div>
                  </div>
                </div>
                <div className="hot-body">
                  <div className="community-table" id="hot-table">
                    {HOT.map((bot) => (
                      <Station key={bot.id} bot={bot} />
                    ))}
                    <div className="table-slab" />
                  </div>
                </div>
              </article>

              <article className="room glass" id="reception">
                <div className="plate">
                  <div>
                    <h2>Reception</h2>
                    <div className="state">Lobby · Jonto HQ</div>
                  </div>
                </div>
                <div className="rec-body">
                  <div className="directory">
                    <h3>Directory</h3>
                    <div>
                      <b>01</b> StayDirect &nbsp;<b>02</b> MyJunto &nbsp;<b>03</b> yTokenize
                    </div>
                    <div>
                      <b>04</b> Back of the Box &nbsp;<b>05</b> Trancher &nbsp;<b>06</b> Ground Up
                    </div>
                    <div style={{ marginTop: 5, paddingTop: 5, borderTop: '1px solid rgba(196,161,90,.35)' }}>
                      <b>Corner</b> Jonto
                      <br />
                      <b>Studio</b> dr eggbot
                      <br />
                      <b>Bay</b> Claude Engineering
                    </div>
                  </div>
                  <div className="front-desk">
                    <div className="logo">Jonto HQ</div>
                    <div className="sub">Welcome</div>
                    <div className="rec-station" id="lad-station">
                      <Station bot={LAD} />
                    </div>
                  </div>
                  <div className="waiting">
                    <div className="wait-sofa" />
                    <div className="wait-label">Visitor lounge</div>
                  </div>
                  <Plant style={{ position: 'relative', left: 'auto', top: 'auto', marginBottom: 20 }} />
                  <Plant style={{ position: 'relative', left: 'auto', top: 'auto', marginBottom: 20 }} />
                  <div className="mat">JONTO HQ</div>
                  <div className="entry">↑ Entrance</div>
                </div>
              </article>

              {HALL_WALKERS.map((walker) => (
                <div key={walker.bot.id} className="walker" style={{ left: walker.left, top: walker.top }}>
                  <Sprite bot={walker.bot} />
                  <div className="nametag">{walker.bot.name}</div>
                </div>
              ))}
            </div>

            <footer>
              <div className="legend">
                <span>
                  <i className="lg" style={{ background: 'var(--green)' }} />
                  No open needs-jonto
                </span>
                <span>
                  <i className="lg" style={{ background: 'var(--amber)' }} />
                  needs-jonto open
                </span>
                <span>
                  <i className="lg" style={{ background: '#8a8278' }} />
                  GitHub unseen
                </span>
                <span>People and poses are a floor drawing, not live activity</span>
              </div>
              <div className="sources">
                Source: GitHub search <code>is:open is:issue user:jon-tompkins</code> for labels needs-jonto, claude, bob, in-progress, and grok, at {when}. A
                repo this token cannot read is unknown, never zero. Back for QA is grok. In progress is in-progress without grok. Queued is
                claude, or bob once needs-jonto is off, with neither of those labels.
              </div>
            </footer>
            <section className="needs-list" aria-label="needs-jonto issues">
              <h2>needs-jonto issues</h2>
              {needs.length === 0 ? (
                <p>{totals.needs === null ? 'No titles from repos this token can see. Unknown is not zero.' : 'No open needs-jonto issues.'}</p>
              ) : (
                <ul>
                  {needs.map((issue) => (
                    <li key={`${issue.repo}#${issue.number}`}>
                      <a href={issue.url} target="_blank" rel="noreferrer noopener">
                        {issue.repo} #{issue.number}
                      </a>{' '}
                      {issue.title}
                    </li>
                  ))}
                </ul>
              )}
              {totals.needs === null && needs.length > 0 ? <p>Unseen repos are not listed, and they are not counted as zero.</p> : null}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
