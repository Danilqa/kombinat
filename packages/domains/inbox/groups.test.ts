import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import { groupInboxRuns } from './groups';

const at = (minute: number) => new Date(Date.UTC(2026, 10, 10, 9, minute)).toISOString();

const run = (id: string, endMinute: number, overrides: Partial<RunRecord> = {}): RunRecord =>
  makeRunRecord({
    id: runIdSchema.parse(id),
    routine: routineNameSchema.parse('triage'),
    startedAt: at(endMinute - 5),
    endedAt: at(endMinute),
    status: 'succeeded',
    resultText: 'Opened #12.',
    ...overrides,
  });

const toIds = (runs: RunRecord[]) => runs.map(({ id }) => id);

test('groups failures first, then findings, then runs that report nothing', () => {
  const runs = [
    run('quiet', 50, { resultText: 'No open incidents. The 5xx rate is 0.02%.' }),
    run('found', 40),
    run('timed-out', 30, { status: 'timed_out', resultText: null }),
    run('empty', 20, { resultText: null }),
    run('aborted', 10, { status: 'aborted' }),
  ];

  assert.deepEqual(
    groupInboxRuns(runs).map(({ group, runs: grouped }) => [group, toIds(grouped)]),
    [
      ['needs_look', ['timed-out', 'aborted']],
      ['findings', ['found']],
      ['quiet', ['quiet', 'empty']],
    ],
  );
});

const pushBlocked = {
  tool: 'Bash',
  preview: 'git push -u origin fix/totals',
  rules: ['Bash(git push *)'],
};

test('a succeeded run that was blocked from an action needs a look, even with nothing to report', () => {
  const runs = [
    run('found', 30),
    run('blocked', 20, { resultText: 'No pull request opened.', blockedActions: [pushBlocked] }),
  ];

  assert.deepEqual(
    groupInboxRuns(runs).map(({ group, runs: grouped }) => [group, toIds(grouped)]),
    [
      ['needs_look', ['blocked']],
      ['findings', ['found']],
    ],
  );
});
