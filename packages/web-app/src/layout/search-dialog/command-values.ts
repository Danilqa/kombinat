import type { RoutineSummary } from 'domains/routine/types';
import type { RunRecord } from 'domains/run/types';
import type { NavItem } from '../nav-items';

export function toRoutineValue(routine: RoutineSummary): string {
  return `routine:${routine.name}`;
}

export function toRunValue(run: RunRecord): string {
  return `run:${run.routine}/${run.id}`;
}

export function toRunNowValue(routine: RoutineSummary): string {
  return `run-now:${routine.name}`;
}

export function toPageValue(item: NavItem): string {
  return `page:${item.to}`;
}
