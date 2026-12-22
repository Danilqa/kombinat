import assert from 'node:assert/strict';
import { test } from 'node:test';

import { accountNameSchema } from 'domains/agent/ids';
import { routineNameSchema } from 'domains/routine/ids';
import type { RoutineDetail, RoutineSummary } from 'domains/routine/types';
import { makeRunRecord } from 'domains/run/mocks';

import { plain } from '../../terminal/text';
import { routineHeaderLines } from './routine-header';

const NOW = Date.parse('2026-10-06T12:00:00Z');

function makeRoutine(overrides: Partial<RoutineSummary> = {}): RoutineSummary {
  return {
    name: routineNameSchema.parse('nightly-sweep'),
    description: 'Sweeps the backlog every night',
    schedule: '0 2 * * *',
    scheduleHuman: 'Daily at 02:00',
    nextRunAt: '2026-10-07T02:00:00Z',
    enabled: true,
    group: null,
    webhook: false,
    webhookGate: null,
    poll: null,
    pollMinutes: null,
    check: null,
    queueLength: 0,
    agent: 'claude',
    account: null,
    model: null,
    effort: null,
    permissionMode: null,
    command: null,
    cwd: '/code/shop',
    timeoutMinutes: 30,
    retries: 0,
    runs: 1,
    maxParallel: 1,
    worktree: false,
    maxBudgetUsd: null,
    maxBudgetTokens: null,
    file: 'routines/nightly-sweep.md',
    running: false,
    lastRun: null,
    lastSkip: null,
    tokenUsage: null,
    memory: false,
    metrics: [],
    startsAfter: null,
    startsWhen: null,
    approval: false,
    ...overrides,
  };
}

function readScreen(summary: RoutineSummary, detail: RoutineDetail | undefined): string[] {
  return routineHeaderLines(summary, detail, 80, NOW).map(line =>
    plain(line)
      .trimEnd()
      .replace(/^(next run|run once) .*/, '$1'),
  );
}

test('a routine with nothing optional shows its schedule, folder, file, next run, last run and limits', () => {
  assert.deepEqual(readScreen(makeRoutine(), undefined), [
    'nightly-sweep',
    'Sweeps the backlog every night',
    '',
    'Daily at 02:00 · 0 2 * * * · claude · ● enabled',
    '',
    'cwd       /code/shop',
    'file      routines/nightly-sweep.md',
    'next run',
    'last run  never',
    'timeout   30 min',
    'budget    none',
  ]);
});

test('a routine with every option shows a row for each, in order, with its chain and one-time runs', () => {
  const routine = makeRoutine({
    enabled: false,
    model: 'claude-opus-5-5',
    effort: 'high',
    permissionMode: 'plan',
    account: accountNameSchema.parse('work'),
    group: 'nightly',
    worktree: true,
    command: 'pnpm sweep',
    check: 'gh issue list',
    metrics: ['found'],
    poll: 'gh pr list',
    pollMinutes: 15,
    lastRun: makeRunRecord({ status: 'succeeded', startedAt: '2026-10-06T11:00:00Z' }),
    lastSkip: {
      at: '2026-10-06T10:00:00Z',
      scheduledFor: '2026-10-06T10:00:00Z',
      reason: 'disabled',
      checkOutput: null,
    },
    tokenUsage: {
      runs: 4,
      counts: { input: 1000, output: 2000, cacheRead: 0, cacheWrite: 0 },
      days: [],
      share: 0.25,
    },
    retries: 2,
    runs: 3,
    maxParallel: 2,
    maxBudgetUsd: 5,
    running: true,
    queueLength: 2,
    startsAfter: routineNameSchema.parse('triage'),
    startsWhen: 'succeeds',
    approval: true,
  });
  const detail: RoutineDetail = {
    ...routine,
    prompt: '',
    skips: [],
    queue: [],
    webhookCalls: [],
    memoryNotes: null,
    oneTimeRuns: [{ routine: routine.name, at: '2026-10-08T09:30:00Z' }],
    chain: [
      {
        name: routineNameSchema.parse('report'),
        scheduleHuman: 'Manual',
        startsAfter: routine.name,
        startsWhen: 'fails',
        approval: false,
        lastRun: null,
      },
    ],
  };
  assert.deepEqual(readScreen(routine, detail), [
    'nightly-sweep  ⠋ running  · 2 in queue',
    'Sweeps the backlog every night',
    '',
    'Daily at 02:00 · 0 2 * * * · claude · claude-opus-5-5 · effort high · permission',
    'plan · ○ disabled',
    '',
    'account   work',
    'group     nightly',
    'cwd       /code/shop',
    'worktree  each run gets its own',
    'command   pnpm sweep',
    'file      routines/nightly-sweep.md',
    'check     gh issue list',
    'metrics   Found',
    'poll      gh pr list · every 15 minutes',
    'next run',
    'after     triage, when it succeeds, once you approve',
    'then      report, when it fails',
    'run once',
    'last run  ✓ Succeeded · 1h ago',
    'last skip 2h ago · disabled',
    'tokens    3K in 7 days · 4 runs · 25% of all routines',
    'timeout   30 min',
    'budget    $5.00',
    'retries   2 after an error, 5\u00a0min apart',
    'runs      3 each time, 2 at once',
  ]);
});

test('without its detail a routine shows no one-time runs and no routines that start after it', () => {
  const routine = makeRoutine({ startsAfter: routineNameSchema.parse('triage'), startsWhen: null });
  const screen = readScreen(routine, undefined);
  assert.ok(!screen.some(line => /^(after|then|run once)\b/.test(line)));
});
