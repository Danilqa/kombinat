import { isMatching, match } from 'ts-pattern';

import { cronRunsBetween } from 'utils/cron';
import { DAY_MS, MINUTE_MS, formatClock, formatDayMonth, formatWeekday } from 'utils/date-time';

import type { RoutineName } from '../routine/ids';
import { getRunStatusLabel } from '../run/status';
import type { RunRecord } from '../run/types';
import type { OneTimeRun } from '../scheduler/types';
import { ESTIMATE_RUNS, MAX_CALENDAR_DAYS } from './constants';
import { calendarEntryIdSchema, type CalendarEntryId } from './ids';
import type {
  CalendarEntry,
  CalendarRange,
  PlannedCalendarEntry,
  PlannedLength,
  PlannedStarts,
  RunCalendarEntry,
  ScheduledRoutine,
} from './types';

const DEFAULT_PLANNED_MINUTES = 20;
const MIN_BLOCK_MINUTES = 10;

export function parseCalendarRange(params: URLSearchParams): CalendarRange | null {
  const from = new Date(params.get('from') ?? '');
  const to = new Date(params.get('to') ?? '');
  const isValid =
    !Number.isNaN(from.getTime()) &&
    !Number.isNaN(to.getTime()) &&
    to > from &&
    to.getTime() - from.getTime() <= MAX_CALENDAR_DAYS * DAY_MS;
  return isValid ? { from, to } : null;
}

function getDurationMinutes(entry: CalendarEntry): number {
  return Math.round((new Date(entry.end).getTime() - new Date(entry.start).getTime()) / MINUTE_MS);
}

function getStateLabel(entry: CalendarEntry): string {
  return match(entry)
    .with(
      { kind: 'planned', estimated: true },
      planned => `planned (estimated ${getDurationMinutes(planned)} min)`,
    )
    .with(
      { kind: 'planned', estimated: false },
      planned => `planned (default ${getDurationMinutes(planned)} min, no past runs)`,
    )
    .with({ kind: 'run' }, run => getRunStatusLabel(run.status).toLowerCase())
    .exhaustive();
}

export function getCalendarEntryOverlapLabel(
  entry: CalendarEntry,
  routinesById: Map<CalendarEntryId, RoutineName>,
): string | null {
  const names = [...new Set(entry.overlaps.map(id => routinesById.get(id) ?? id))];
  return names.length > 0 ? `Overlaps with ${names.join(', ')}` : null;
}

export function getCalendarEntryTitle(entry: CalendarEntry, overlapLabel: string | null): string {
  const start = new Date(entry.start);
  const day = `${formatWeekday(start)} ${formatDayMonth(start)}`;
  const summary = `${entry.routine}, ${day}, ${formatClock(start)}–${formatClock(new Date(entry.end))}, ${getStateLabel(entry)}`;
  return [summary, overlapLabel].filter(Boolean).join('\n');
}

export function countOverlapPairs(entries: Array<Pick<CalendarEntry, 'id' | 'overlaps'>>): number {
  const pairs = new Set(
    entries.flatMap(entry => entry.overlaps.map(other => [entry.id, other].sort().join('\u0000'))),
  );
  return pairs.size;
}

function median(values: number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid];
  if (upper === undefined) return null;
  const lower = sorted.length % 2 === 0 ? (sorted[mid - 1] ?? upper) : upper;
  return (lower + upper) / 2;
}

function checkCanEstimateFromRun(run: RunRecord, routine: RoutineName): boolean {
  return run.routine === routine && run.endedAt !== null && !isMatching({ status: 'aborted' }, run);
}

export function estimatePlannedMinutes(
  routine: ScheduledRoutine,
  runs: RunRecord[],
): PlannedLength {
  const finished = runs
    .flatMap(run =>
      checkCanEstimateFromRun(run, routine.name) && run.endedAt !== null
        ? [(new Date(run.endedAt).getTime() - new Date(run.startedAt).getTime()) / MINUTE_MS]
        : [],
    )
    .slice(0, ESTIMATE_RUNS);
  const typical = median(finished);
  if (typical === null)
    return { minutes: Math.min(DEFAULT_PLANNED_MINUTES, routine.timeoutMinutes), estimated: false };
  return {
    minutes: Math.max(MIN_BLOCK_MINUTES, Math.min(Math.ceil(typical), routine.timeoutMinutes)),
    estimated: true,
  };
}

// The typical cost of a run, from the last runs that reported one, newest first as runs come.
export function estimateRunCost(routine: RoutineName, runs: RunRecord[]): number | null {
  const costs = runs
    .flatMap(run =>
      checkCanEstimateFromRun(run, routine) && run.costUsd !== null ? [run.costUsd] : [],
    )
    .slice(0, ESTIMATE_RUNS);
  return median(costs);
}

function toRunEntry(run: RunRecord, now: Date): RunCalendarEntry {
  const start = new Date(run.startedAt);
  const rawEnd = run.endedAt ? new Date(run.endedAt) : now;
  const end = new Date(Math.max(rawEnd.getTime(), start.getTime() + MIN_BLOCK_MINUTES * MINUTE_MS));
  return {
    id: calendarEntryIdSchema.parse(`run:${run.routine}:${run.id}`),
    routine: run.routine,
    start: start.toISOString(),
    end: end.toISOString(),
    kind: 'run',
    status: run.status,
    runId: run.id,
    trigger: run.trigger,
    estimated: false,
    overlaps: [],
  };
}

function markOverlaps(entries: CalendarEntry[]): CalendarEntry[] {
  const sorted = [...entries].sort((a, b) => a.start.localeCompare(b.start));
  sorted.forEach((entry, index) => {
    for (const other of sorted.slice(index + 1)) {
      if (other.start >= entry.end) break;
      if (entry.routine === other.routine) continue;
      entry.overlaps.push(other.id);
      other.overlaps.push(entry.id);
    }
  });
  return sorted;
}

function toPlannedEntry(
  idPrefix: string,
  routine: ScheduledRoutine,
  start: Date,
  { minutes, estimated }: PlannedLength,
): PlannedCalendarEntry {
  return {
    id: calendarEntryIdSchema.parse(`${idPrefix}:${routine.name}:${start.toISOString()}`),
    routine: routine.name,
    start: start.toISOString(),
    end: new Date(start.getTime() + minutes * MINUTE_MS).toISOString(),
    kind: 'planned',
    status: null,
    runId: null,
    trigger: null,
    estimated,
    overlaps: [],
  };
}

export function listPlannedStarts(
  routine: ScheduledRoutine,
  oneTimeRuns: OneTimeRun[],
  from: Date,
  to: Date,
): PlannedStarts {
  if (!routine.enabled || from >= to) return { scheduled: [], once: [] };
  const scheduled = routine.schedule === null ? [] : cronRunsBetween(routine.schedule, from, to);
  const once = oneTimeRuns.flatMap(({ routine: name, at }) => {
    const start = new Date(at);
    return name === routine.name && start >= from && start < to ? [start] : [];
  });
  return { scheduled, once };
}

export function buildCalendar(
  routines: ScheduledRoutine[],
  runs: RunRecord[],
  oneTimeRuns: OneTimeRun[],
  from: Date,
  to: Date,
  now = new Date(),
): CalendarEntry[] {
  const runEntries = runs
    .filter(r => new Date(r.startedAt) < to && new Date(r.endedAt ?? now) > from)
    .map(r => toRunEntry(r, now));
  const plannedFrom = new Date(Math.max(from.getTime(), now.getTime()));
  const plannedEntries = routines.flatMap((routine): PlannedCalendarEntry[] => {
    const { scheduled, once } = listPlannedStarts(routine, oneTimeRuns, plannedFrom, to);
    if (scheduled.length === 0 && once.length === 0) return [];
    const length = estimatePlannedMinutes(routine, runs);
    return [
      ...scheduled.map(start => toPlannedEntry('planned', routine, start, length)),
      ...once.map(start => toPlannedEntry('once', routine, start, length)),
    ];
  });
  return markOverlaps([...runEntries, ...plannedEntries]);
}
