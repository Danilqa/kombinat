import { isMatching } from 'ts-pattern';

import { DAY_MS } from 'utils/date-time';

import type { AccountName } from '../agent/ids';
import { listAccounts } from '../agent/utils';
import type { PlanUsage } from '../agent/types';
import type { RoutineName } from '../routine/ids';
import type { RunRecord } from '../run/types';
import type { OneTimeRun } from '../scheduler/types';
import { listPlannedStarts } from '../scheduler/utils';
import { MAX_FORECAST_WAITING_RUNS, MIN_FORECAST_USED_RATIO } from './constants';
import type {
  ForecastRoutine,
  ForecastWaitingRun,
  PlanEstimate,
  PlanForecast,
  RoutineForecast,
} from './types';
import { estimateRunCost } from './utils';

const WEEK_MS = 7 * DAY_MS;

interface PlannedRun {
  routine: RoutineName;
  start: Date;
  ratio: number | null;
}

// What this week's Claude runs on the account cost until the plan usage was last reported.
function sumWeekCost(runs: RunRecord[], account: AccountName | null, from: Date, to: Date): number {
  return runs.reduce((sum, run) => {
    const startedAt = new Date(run.startedAt);
    const isCounted =
      isMatching({ agent: 'claude', account }, run) &&
      run.costUsd !== null &&
      startedAt >= from &&
      startedAt <= to;
    return isCounted && run.costUsd !== null ? sum + run.costUsd : sum;
  }, 0);
}

function listPlannedRuns(
  account: AccountName | null,
  routines: ForecastRoutine[],
  runs: RunRecord[],
  oneTimeRuns: OneTimeRun[],
  from: Date,
  to: Date,
  ratioPerUsd: number,
): PlannedRun[] {
  return routines
    .filter(routine => isMatching({ agent: 'claude', account }, routine))
    .flatMap(routine => {
      const { scheduled, once } = listPlannedStarts(routine, oneTimeRuns, from, to);
      const cost = estimateRunCost(routine.name, runs);
      const ratio = cost === null ? null : cost * ratioPerUsd;
      return [...scheduled, ...once].map(start => ({ routine: routine.name, start, ratio }));
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

function estimatePlan(usedRatio: number, plannedRuns: PlannedRun[]): PlanEstimate {
  const byRoutine = new Map<RoutineName, RoutineForecast>();
  const waitingRuns: ForecastWaitingRun[] = [];
  let plannedRatio = 0;
  let unestimatedRuns = 0;
  for (const { routine, start, ratio } of plannedRuns) {
    if (ratio === null) {
      unestimatedRuns += 1;
      continue;
    }
    plannedRatio += ratio;
    const forecast = byRoutine.get(routine) ?? { routine, ratio: 0, runs: 0 };
    byRoutine.set(routine, { routine, ratio: forecast.ratio + ratio, runs: forecast.runs + 1 });
    // The scheduler holds a run while the plan is used up, and the run that uses it up waits too.
    if (usedRatio + plannedRatio >= 1) waitingRuns.push({ routine, start: start.toISOString() });
  }
  return {
    plannedRatio,
    plannedRuns: plannedRuns.length - unestimatedRuns,
    unestimatedRuns,
    runsOutAt: waitingRuns[0]?.start ?? null,
    waitingRuns: waitingRuns.slice(0, MAX_FORECAST_WAITING_RUNS),
    waitingRunCount: waitingRuns.length,
    routines: [...byRoutine.values()].sort(
      (a, b) => b.ratio - a.ratio || a.routine.localeCompare(b.routine),
    ),
  };
}

// The weekly limit of one Claude account until its reset: what is used, and what the planned runs
// would add at the cost of their routine's last runs. A dollar of runs costs the share of the limit
// that this week's runs used per dollar so far, so the user's own Claude sessions raise it too.
export function buildPlanForecast(
  account: AccountName | null,
  usage: PlanUsage | null,
  routines: ForecastRoutine[],
  runs: RunRecord[],
  oneTimeRuns: OneTimeRun[],
  now: Date,
): PlanForecast | null {
  const week = usage?.week ?? null;
  if (usage === null || week === null) return null;
  const resetsAt = new Date(week.resetsAt);
  if (resetsAt <= now) return null;
  const weekStart = new Date(resetsAt.getTime() - WEEK_MS);
  const spentUsd = sumWeekCost(runs, account, weekStart, new Date(usage.updatedAt));
  const canEstimate = week.usedRatio >= MIN_FORECAST_USED_RATIO && spentUsd > 0;
  const estimate = canEstimate
    ? estimatePlan(
        week.usedRatio,
        listPlannedRuns(
          account,
          routines,
          runs,
          oneTimeRuns,
          now,
          resetsAt,
          week.usedRatio / spentUsd,
        ),
      )
    : null;
  return { account, usedRatio: week.usedRatio, resetsAt: week.resetsAt, estimate };
}

// One forecast for each account that a Claude routine runs on and that reported its weekly limit.
export function buildPlanForecasts(
  routines: ForecastRoutine[],
  runs: RunRecord[],
  oneTimeRuns: OneTimeRun[],
  readPlanUsage: (account: AccountName | null) => PlanUsage | null,
  now = new Date(),
): PlanForecast[] {
  const claudeRoutines = routines.filter(isMatching({ agent: 'claude' }));
  return listAccounts(claudeRoutines).flatMap(account => {
    const forecast = buildPlanForecast(
      account,
      readPlanUsage(account),
      claudeRoutines,
      runs,
      oneTimeRuns,
      now,
    );
    return forecast === null ? [] : [forecast];
  });
}
