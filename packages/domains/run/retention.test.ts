import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from './ids';
import { makeRunRecord } from './mocks';
import { findExpiredRuns } from './retention';
import type { RunRecord } from './types';

const toIds = (runs: RunRecord[]) => runs.map(({ routine, id }) => `${routine}/${id}`);

test('expires runs older than the retention but keeps active runs and the newest of each routine', () => {
  const now = new Date(Date.UTC(2026, 10, 20, 9));
  const daysAgo = (routine: string, days: number, overrides: Partial<RunRecord> = {}) =>
    makeRunRecord({
      id: runIdSchema.parse(`run-${days}`),
      routine: routineNameSchema.parse(routine),
      startedAt: new Date(now.getTime() - days * 86_400_000).toISOString(),
      status: 'succeeded',
      ...overrides,
    });
  const runs = [
    daysAgo('a', 1),
    daysAgo('a', 8),
    daysAgo('a', 9, { status: 'running' }),
    daysAgo('a', 10, { replyPid: 42 }),
    daysAgo('a', 6),
    daysAgo('b', 20),
    daysAgo('b', 30),
  ];

  assert.deepEqual(toIds(findExpiredRuns(runs, 7, now)), ['a/run-8', 'b/run-30']);
});
