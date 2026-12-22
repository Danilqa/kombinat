import { isMatching } from 'ts-pattern';

import { getDayWindowStart, listDayWindowDates, toLocalDate } from 'utils/date-time';
import { formatShare, formatSignedPercent } from 'utils/number-format';

import type { RoutineName } from '../routine/ids';
import { checkHasRunEnded, checkHasRunFailed, getRunDurationMs } from '../run/status';
import { getTokenTotal } from '../run/tokens';
import type { RunRecord } from '../run/types';
import { getRunRetentionLabel } from '../settings/utils';
import { INSIGHTS_PERIODS } from './constants';
import { insightsPeriodSchema } from './schemas';
import type {
  Insights,
  InsightsDay,
  InsightsMetric,
  InsightsMetricDay,
  InsightsPeriod,
  InsightsRoutine,
  InsightsTotals,
} from './types';

// Without days the period is the first one. Anything else is not a period.
export function parseInsightsPeriod(params: URLSearchParams): InsightsPeriod | null {
  const days = params.get('days');
  if (days === null) return INSIGHTS_PERIODS[0];
  const parsed = insightsPeriodSchema.safeParse(Number(days));
  return parsed.success ? parsed.data : null;
}

function sumRuns(runs: RunRecord[]): InsightsTotals {
  let finished = 0;
  let failed = 0;
  let tokens = 0;
  let timed = 0;
  let runMs = 0;
  for (const run of runs) {
    if (run.tokens !== null) tokens += getTokenTotal(run.tokens);
    if (!checkHasRunEnded(run)) continue;
    finished += 1;
    if (checkHasRunFailed(run)) failed += 1;
    // An aborted run ends when the daemon next notices its runner is gone, maybe hours later.
    if (isMatching({ status: 'aborted' }, run)) continue;
    timed += 1;
    runMs += getRunDurationMs(run);
  }
  return {
    runs: runs.length,
    finished,
    failed,
    tokens,
    averageRunMs: timed === 0 ? null : Math.round(runMs / timed),
  };
}

function groupByRoutine(runs: RunRecord[]): Map<RoutineName, RunRecord[]> {
  const groups = new Map<RoutineName, RunRecord[]>();
  for (const run of runs) {
    const group = groups.get(run.routine);
    if (group === undefined) groups.set(run.routine, [run]);
    else group.push(run);
  }
  return groups;
}

function compareRoutines(a: InsightsRoutine, b: InsightsRoutine): number {
  return (
    (b.tokens ?? -1) - (a.tokens ?? -1) || b.runs - a.runs || a.routine.localeCompare(b.routine)
  );
}

function listRoutines(runs: RunRecord[], allTokens: number): InsightsRoutine[] {
  return [...groupByRoutine(runs)]
    .map(([routine, group]): InsightsRoutine => {
      const totals = sumRuns(group);
      const hasTokens = group.some(run => run.tokens !== null);
      return {
        ...totals,
        routine,
        tokens: hasTokens ? totals.tokens : null,
        share: allTokens === 0 ? 0 : totals.tokens / allTokens,
      };
    })
    .sort(compareRoutines);
}

function sumMetric(runs: RunRecord[], name: string): number {
  return runs.reduce((sum, run) => sum + (run.metrics?.[name] ?? 0), 0);
}

function sumMetricByDay(runs: RunRecord[], name: string, dates: string[]): InsightsMetricDay[] {
  const totals = new Map(dates.map(date => [date, 0]));
  for (const run of runs) {
    const date = toLocalDate(new Date(run.startedAt));
    const total = totals.get(date);
    if (total !== undefined) totals.set(date, total + (run.metrics?.[name] ?? 0));
  }
  return dates.map(date => ({ date, total: totals.get(date) ?? 0 }));
}

function listMetrics(
  runs: RunRecord[],
  previousRuns: RunRecord[],
  isPreviousDeleted: boolean,
  dates: string[],
): InsightsMetric[] {
  const previousGroups = groupByRoutine(previousRuns);
  return [...groupByRoutine(runs)]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .flatMap(([routine, group]) => {
      const names = new Set(group.flatMap(run => Object.keys(run.metrics ?? {})));
      return [...names].map((name): InsightsMetric => ({
        routine,
        name,
        total: sumMetric(group, name),
        runs: group.filter(run => run.metrics?.[name] !== undefined).length,
        previous: isPreviousDeleted ? null : sumMetric(previousGroups.get(routine) ?? [], name),
        daily: sumMetricByDay(group, name, dates),
      }));
    });
}

function shiftDays(date: Date, days: number): Date {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() - days);
  return shifted;
}

function sumRunsByDay(runs: RunRecord[], dates: string[]): InsightsDay[] {
  const daily = dates.map(date => ({ date, runs: 0, failed: 0, tokens: 0 }));
  const dayIndexes = new Map(dates.map((date, index) => [date, index]));
  for (const run of runs) {
    const day = daily[dayIndexes.get(toLocalDate(new Date(run.startedAt))) ?? -1];
    if (day === undefined) continue;
    day.runs += 1;
    if (checkHasRunFailed(run)) day.failed += 1;
    if (run.tokens !== null) day.tokens += getTokenTotal(run.tokens);
  }
  return daily;
}

// The runs that started today and the days before it, by day in the local time zone. Today has not
// ended yet, so the period before stops at this time of day too, to compare like with like.
export function buildInsights(
  runs: RunRecord[],
  days: InsightsPeriod,
  now: Date,
  retentionDays: number | null,
): Insights {
  const start = getDayWindowStart(now, days).getTime();
  const previousStart = getDayWindowStart(now, days * 2).getTime();
  const previousEnd = shiftDays(now, days).getTime();
  const current: RunRecord[] = [];
  const previous: RunRecord[] = [];
  for (const run of runs) {
    const startedAt = new Date(run.startedAt).getTime();
    if (startedAt >= start) current.push(run);
    else if (startedAt >= previousStart && startedAt < previousEnd) previous.push(run);
  }
  const dates = listDayWindowDates(now, days);
  const daily = sumRunsByDay(current, dates);
  const currentTotals = sumRuns(current);
  const isPreviousDeleted = retentionDays !== null && retentionDays < days * 2;
  return {
    days,
    retentionDays,
    current: currentTotals,
    previous: isPreviousDeleted ? null : sumRuns(previous),
    daily,
    routines: listRoutines(current, currentTotals.tokens),
    metrics: listMetrics(current, previous, isPreviousDeleted, dates),
  };
}

export function formatInsightsChange(
  current: number,
  previous: number | null,
  days: InsightsPeriod,
): string {
  const before = `prior ${days} days`;
  if (previous === null || previous === 0) return `None in ${before}`;
  const change = formatSignedPercent((current - previous) / previous);
  return change === '0%' ? `Same as ${before}` : `${change} vs ${before}`;
}

export function formatRetentionNote(retentionDays: number | null): string {
  return `Runs kept for ${getRunRetentionLabel(retentionDays).toLowerCase()}`;
}

export function formatFailedShare({ failed, finished }: InsightsTotals): string {
  return finished === 0 ? 'No finished runs' : `${formatShare(failed / finished)} of finished runs`;
}
