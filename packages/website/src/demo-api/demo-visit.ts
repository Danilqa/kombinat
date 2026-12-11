import { P, isMatching } from 'ts-pattern';
import { DAY_MS, HOUR_MS } from 'utils/date-time';
import { parseJson } from 'utils/json';

const VISIT_KEY = 'kombinat-website:demo-visit';
const AWAY_MS = HOUR_MS;
const LONGEST_DEMO_MS = DAY_MS;

export interface DemoVisit {
  loadedAt: number;
  seenAt: number;
}

export interface DemoStorage extends Pick<Storage, 'getItem' | 'setItem'> {}

function readVisit(storage: DemoStorage | null): DemoVisit | null {
  try {
    const visit = parseJson(storage?.getItem(VISIT_KEY) ?? '');
    return isMatching({ loadedAt: P.number, seenAt: P.number }, visit) ? visit : null;
  } catch {
    return null;
  }
}

function checkCanGoOn(visit: DemoVisit, now: number): boolean {
  const awayMs = now - visit.seenAt;
  return awayMs >= 0 && awayMs < AWAY_MS && now - visit.loadedAt < LONGEST_DEMO_MS;
}

export function readDemoLoadedAt(storage: DemoStorage | null, now: number): number {
  const visit = readVisit(storage);
  return visit !== null && checkCanGoOn(visit, now) ? visit.loadedAt : now;
}

export function saveDemoVisit(storage: DemoStorage | null, visit: DemoVisit) {
  try {
    storage?.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    return;
  }
}
