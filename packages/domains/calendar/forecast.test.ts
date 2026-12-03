import assert from 'node:assert/strict';
import { test } from 'node:test';

import { accountNameSchema, type AccountName } from '../agent/ids';
import type { AgentName } from '../agent/types';
import type { PlanUsage } from '../daemon/types';
import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import type { OneTimeRun } from '../scheduler/types';
import { buildPlanForecast, buildPlanForecasts } from './forecast';
import type { ForecastRoutine } from './types';

const NOW = new Date('2026-12-03T10:00:00Z');
const RESETS_AT = '2026-12-05T10:00:00Z';
const WORK = accountNameSchema.parse('work');

const routine = (
  name: string,
  agent: AgentName = 'claude',
  account: AccountName | null = null,
): ForecastRoutine => ({
  name: routineNameSchema.parse(name),
  schedule: null,
  enabled: true,
  timeoutMinutes: 60,
  agent,
  account,
});

const run = (
  name: string,
  startedAt: string,
  costUsd: number | null,
  overrides: Partial<RunRecord> = {},
): RunRecord =>
  makeRunRecord({
    id: runIdSchema.parse(`${name}-${startedAt}`),
    routine: routineNameSchema.parse(name),
    startedAt,
    endedAt: startedAt,
    status: 'succeeded',
    costUsd,
    ...overrides,
  });

const once = (name: string, at: string): OneTimeRun => ({
  routine: routineNameSchema.parse(name),
  at,
});

const usage = (usedRatio: number, resetsAt = RESETS_AT): PlanUsage => ({
  session: null,
  week: { usedRatio, resetsAt },
  updatedAt: '2026-12-03T09:00:00Z',
});

// $50 of runs used half of the week, so a dollar costs 1% of the limit.
const weekRuns = [
  run('night', '2026-12-02T02:00:00Z', 20),
  run('night', '2026-12-01T02:00:00Z', 20),
  run('review', '2026-11-30T09:00:00Z', 10),
];

test('planned runs add the cost of their last runs at the share a dollar used this week', () => {
  const forecast = buildPlanForecast(
    null,
    usage(0.5),
    [routine('night'), routine('review')],
    weekRuns,
    [
      once('night', '2026-12-04T02:00:00Z'),
      once('review', '2026-12-03T12:00:00Z'),
      once('review', '2026-12-04T12:00:00Z'),
      once('night', '2026-12-05T02:00:00Z'),
    ],
    NOW,
  );
  assert.ok(forecast?.estimate);
  const { estimate } = forecast;
  assert.equal(forecast.usedRatio, 0.5);
  assert.ok(Math.abs(estimate.plannedRatio - 0.6) < 1e-9);
  assert.equal(estimate.plannedRuns, 4);
  assert.deepEqual(
    estimate.routines.map(({ routine, runs }) => [routine, runs]),
    [
      ['night', 2],
      ['review', 2],
    ],
  );
  // 0.5 + 0.1 + 0.2 + 0.1 is 0.9, and the last night run goes past the limit.
  assert.equal(estimate.runsOutAt, '2026-12-05T02:00:00.000Z');
  assert.deepEqual(
    estimate.waitingRuns.map(({ routine, start }) => [routine, start]),
    [['night', '2026-12-05T02:00:00.000Z']],
  );
  assert.equal(estimate.waitingRunCount, 1);
});

test('a planned run costs the median of the last 5 finished runs of its routine', () => {
  const runs = [
    run('night', '2026-12-03T02:00:00Z', null, { status: 'running', endedAt: null }),
    run('night', '2026-12-02T02:00:00Z', 4),
    run('night', '2026-12-01T02:00:00Z', 100, { status: 'aborted' }),
    run('night', '2026-11-30T02:00:00Z', 6),
    run('night', '2026-11-29T02:00:00Z', 2),
    run('night', '2026-11-28T02:00:00Z', 8),
    run('night', '2026-11-27T02:00:00Z', 10),
    run('night', '2026-11-26T02:00:00Z', 1000),
  ];
  const forecast = buildPlanForecast(
    null,
    usage(0.5),
    [routine('night')],
    runs,
    [once('night', '2026-12-04T02:00:00Z')],
    NOW,
  );
  // This week's runs cost $112, so one at the median of $6 adds 6 * 0.5 / 112 of the limit.
  assert.ok(Math.abs((forecast?.estimate?.plannedRatio ?? 0) - (6 * 0.5) / 112) < 1e-9);
});

test("only this week's Claude runs on the account set what a dollar costs", () => {
  const runs = [
    ...weekRuns,
    run('review', '2026-11-28T09:00:00Z', 1000),
    run('review', '2026-12-03T09:30:00Z', 1000),
    run('other', '2026-12-02T03:00:00Z', 1000, { account: WORK }),
    run('codex', '2026-12-02T04:00:00Z', 1000, { agent: 'codex' }),
  ];
  const forecast = buildPlanForecast(
    null,
    usage(0.5),
    [routine('night')],
    runs,
    [once('night', '2026-12-04T02:00:00Z')],
    NOW,
  );
  // A night run costs $20, at 1% of the limit a dollar.
  assert.ok(Math.abs((forecast?.estimate?.plannedRatio ?? 0) - 0.2) < 1e-9);
});

test('waits for more of the week to be used before it estimates', () => {
  const forecast = buildPlanForecast(null, usage(0.04), [routine('night')], weekRuns, [], NOW);
  assert.ok(forecast);
  assert.equal(forecast.usedRatio, 0.04);
  assert.equal(forecast.estimate, null);
});

test('counts the planned runs of a routine without a cost apart', () => {
  const forecast = buildPlanForecast(
    null,
    usage(0.5),
    [routine('night'), routine('fresh')],
    weekRuns,
    [once('fresh', '2026-12-04T02:00:00Z'), once('night', '2026-12-04T03:00:00Z')],
    NOW,
  );
  assert.ok(forecast?.estimate);
  assert.equal(forecast.estimate.plannedRuns, 1);
  assert.equal(forecast.estimate.unestimatedRuns, 1);
});

test('a plan that is used up makes every planned run wait', () => {
  const forecast = buildPlanForecast(
    null,
    usage(1),
    [routine('night')],
    weekRuns,
    [once('night', '2026-12-04T02:00:00Z'), once('night', '2026-12-05T02:00:00Z')],
    NOW,
  );
  assert.equal(forecast?.estimate?.waitingRunCount, 2);
});

test('forecasts each account that a Claude routine runs on and that has a current weekly limit', () => {
  const routines = [
    routine('night'),
    routine('work-night', 'claude', WORK),
    routine('codex', 'codex', accountNameSchema.parse('codex-only')),
  ];
  const usages = new Map<AccountName | null, PlanUsage>([
    [null, usage(0.5)],
    [WORK, usage(0.5, '2026-12-03T09:00:00Z')],
    [accountNameSchema.parse('codex-only'), usage(0.5)],
  ]);
  const forecasts = buildPlanForecasts(
    routines,
    weekRuns,
    [],
    account => usages.get(account) ?? null,
    NOW,
  );
  assert.deepEqual(
    forecasts.map(({ account }) => account),
    [null],
  );
});
