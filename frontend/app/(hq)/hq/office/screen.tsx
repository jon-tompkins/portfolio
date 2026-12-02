import { GateFor } from '../Gate';
import { hqAccess } from '@/lib/hq/gate';
import { fetchOfficeSnapshot, type OfficeSnapshot } from '@/lib/hq/office';
import { fetchCards, type ProjectCard } from '@/lib/hq/projects';
import OfficeFloor from './OfficeFloor';

/** Owner sees the floor. Everyone else sees the same password gate as /hq, with no office data. */
export async function renderOffice({ cookie, auth }: { cookie?: string; auth?: string }) {
  const access = hqAccess(cookie, auth);
  if (access.status !== 'owner') return <GateFor access={access} />;

  let snapshot: OfficeSnapshot | null = null;
  let error: string | null = null;
  try {
    snapshot = await fetchOfficeSnapshot();
  } catch (e) {
    error = (e as Error).message || 'Could not load GitHub issues.';
  }
  let cards: Map<string, ProjectCard> | null = null;
  try {
    cards = await fetchCards();
  } catch {
    cards = null; // shown as unknown
  }
  return <OfficeFloor login={access.login} snapshot={snapshot} cards={cards} error={error} />;
}
