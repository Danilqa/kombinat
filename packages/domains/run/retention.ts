import { DAY_MS } from 'utils/date-time';

import type { RoutineName } from '../routine/ids';
import { compareRunsByNewest } from './runs-page';
import { checkIsRunActive } from './status';
import type { RunRecord } from './types';

// The newest run of each routine stays, so its last outcome never disappears.
export function findExpiredRuns(runs: RunRecord[], retentionDays: number, now: Date): RunRecord[] {
  const cutoff = now.getTime() - retentionDays * DAY_MS;
  const newest = new Map<RoutineName, RunRecord>();
  for (const run of runs) {
    const current = newest.get(run.routine);
    if (current === undefined || compareRunsByNewest(run, current) < 0)
      newest.set(run.routine, run);
  }
  return runs.filter(
    run =>
      !checkIsRunActive(run) &&
      new Date(run.startedAt).getTime() < cutoff &&
      newest.get(run.routine) !== run,
  );
}
