import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import type { Skip } from '../scheduler/types';
import { routineNameSchema } from './ids';
import { buildRoutineSummary, type RoutineSettings, type RoutineSummaryInput } from './summary';

const SETTINGS: RoutineSettings = {
  name: routineNameSchema.parse('pr-review'),
  description: 'Reviews the open pull requests',
  schedule: '0 9 * * *',
  enabled: true,
  group: 'code',
  webhook: false,
  webhookGate: null,
  poll: null,
  pollMinutes: null,
  check: null,
  agent: 'claude',
  account: null,
  model: 'claude-sonnet-4-5',
  fallbackModel: null,
  effort: 'high',
  permissionMode: 'auto',
  command: null,
  cwd: '/Users/ada/app',
  timeoutMinutes: 55,
  retries: 1,
  runs: 1,
  maxParallel: 1,
  worktree: true,
  maxBudgetUsd: 2,
  maxBudgetTokens: null,
  memory: true,
  metrics: ['reviews'],
  startsAfter: null,
  startsWhen: null,
  approval: false,
};

const ENDED_RUN: RunRecord = makeRunRecord({
  status: 'succeeded',
  endedAt: '2026-12-09T09:10:00Z',
});

const SKIP: Skip = {
  at: '2026-12-08T09:00:00Z',
  scheduledFor: '2026-12-08T09:00:00Z',
  reason: 'already_running',
  checkOutput: null,
};

const INPUT: RoutineSummaryInput = {
  settings: SETTINGS,
  runs: [ENDED_RUN],
  oneTimeRuns: [],
  lastSkip: SKIP,
  queue: [],
  tokenUsage: null,
  isStarting: false,
  file: 'routines/pr-review.md',
  now: new Date('2026-12-09T14:00:00'),
};

test('a summary has the settings of the routine and what its state says of it', () => {
  const summary = buildRoutineSummary(INPUT);
  assert.deepEqual(summary, {
    ...SETTINGS,
    scheduleHuman: 'Daily at 09:00',
    nextRunAt: new Date('2026-12-10T09:00:00').toISOString(),
    queueLength: 0,
    file: 'routines/pr-review.md',
    running: false,
    lastRun: ENDED_RUN,
    lastSkip: SKIP,
    tokenUsage: null,
  });
  assert.deepEqual(Object.keys(summary).slice(0, 6), [
    'name',
    'description',
    'schedule',
    'scheduleHuman',
    'nextRunAt',
    'enabled',
  ]);
});

test('the next run is the earliest of the schedule and the one-time runs, and none when disabled', () => {
  const at = new Date('2026-12-09T20:00:00').toISOString();
  const oneTimeRuns = [{ routine: SETTINGS.name, at }];
  assert.equal(buildRoutineSummary({ ...INPUT, oneTimeRuns }).nextRunAt, at);
  assert.equal(
    buildRoutineSummary({ ...INPUT, settings: { ...SETTINGS, enabled: false } }).nextRunAt,
    null,
  );
  assert.equal(
    buildRoutineSummary({ ...INPUT, settings: { ...SETTINGS, schedule: null } }).scheduleHuman,
    'Manual',
  );
});

test('a routine runs while a run starts, waits in the queue or is active', () => {
  assert.equal(buildRoutineSummary({ ...INPUT, isStarting: true }).running, true);
  const queued = buildRoutineSummary({
    ...INPUT,
    queue: [{ trigger: 'schedule' }, { trigger: 'webhook' }],
  });
  assert.equal(queued.queueLength, 2);
  assert.equal(queued.running, true);
  assert.equal(buildRoutineSummary({ ...INPUT, runs: [makeRunRecord()] }).running, true);
});

test('the webhooks that wait for a disabled routine count in its queue but do not keep it running', () => {
  const disabled = { ...INPUT, settings: { ...SETTINGS, enabled: false } };
  const summary = buildRoutineSummary({ ...disabled, queue: [{ trigger: 'webhook' }] });
  assert.equal(summary.queueLength, 1);
  assert.equal(summary.running, false);
  assert.equal(buildRoutineSummary({ ...disabled, queue: [{ trigger: 'manual' }] }).running, true);
});

test('a routine without runs has no last run', () => {
  assert.equal(buildRoutineSummary({ ...INPUT, runs: [], lastSkip: null }).lastRun, null);
});
