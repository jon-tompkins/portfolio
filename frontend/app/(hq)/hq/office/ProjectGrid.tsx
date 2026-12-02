import { OFFICE_ROOMS, type Count, type OfficeSnapshot } from '@/lib/hq/office';
import { projectSlug, type ProjectCard } from '@/lib/hq/projects';

function Num({ label, count, hot }: { label: string; count: Count; hot?: boolean }) {
  return (
    <span className={hot && count ? 'text-amber-300' : 'text-zinc-400'}>
      <b className="font-semibold">{count === null ? '?' : count}</b> {label}
    </span>
  );
}

/** The useful view: one card per project, click through for detail. The floor drawing sits below it. */
export function ProjectGrid({ snapshot, cards }: { snapshot: OfficeSnapshot | null; cards: Map<string, ProjectCard> | null }) {
  return (
    <nav aria-label="Projects" className="mx-auto grid max-w-6xl gap-3 px-4 py-5 sm:grid-cols-2 lg:grid-cols-3">
      {OFFICE_ROOMS.map((meta) => {
        const room = snapshot?.rooms[meta.id];
        const card = cards?.get(projectSlug(meta.repo));
        return (
          <a
            key={meta.id}
            href={`/hq/p/${projectSlug(meta.repo)}`}
            className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 hover:border-zinc-600"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">
                {meta.name}
                {card?.status ? <span className="ml-2 text-xs font-normal text-amber-300">{card.status}</span> : null}
              </span>
              <span className="text-xs text-zinc-500">{card?.owner ?? (cards ? 'no owner set' : 'owner unknown')}</span>
            </span>
            <span className="line-clamp-2 text-sm text-zinc-400">
              {card?.northStar ?? (cards ? 'No north star yet' : 'Project card unknown')}
            </span>
            <span className="mt-auto flex flex-wrap gap-x-3 text-xs">
              <Num label="need you" count={room?.needs ?? null} hot />
              <Num label="queued" count={room?.queued ?? null} />
              <Num label="in progress" count={room?.wip ?? null} />
              <Num label="QA" count={room?.back ?? null} />
            </span>
          </a>
        );
      })}
    </nav>
  );
}
