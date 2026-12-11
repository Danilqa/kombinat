import assert from 'node:assert/strict';
import { test } from 'node:test';

import { runIdSchema } from '../run/ids';
import type { QueuedRun } from '../run/types';
import { routineNameSchema } from './ids';
import { decideCancelQueuedRun } from './queue';

const ROUTINE = routineNameSchema.parse('triage-issue');
const OTHER = routineNameSchema.parse('pr-review');
const ID = runIdSchema.parse('hammer-1200-09112026');

const QUEUED: QueuedRun = {
  routine: ROUTINE,
  id: ID,
  trigger: 'webhook',
  scheduledFor: null,
  maxParallel: 1,
  queuedAt: '2026-11-09T12:00:00Z',
  startedAfter: null,
  flowRun: null,
  conversation: null,
};

test('a queued run of the routine is the one to cancel', () => {
  assert.equal(decideCancelQueuedRun(ID, { routine: ROUTINE, queuedRuns: [QUEUED] }), QUEUED);
});

test('a run that no longer waits, or waits for another routine, answers 404', () => {
  const error = {
    status: 404,
    error: 'triage-issue has no queued run hammer-1200-09112026, it may have started already',
  };
  assert.deepEqual(decideCancelQueuedRun(ID, { routine: ROUTINE, queuedRuns: [] }), error);
  assert.deepEqual(
    decideCancelQueuedRun(ID, { routine: ROUTINE, queuedRuns: [{ ...QUEUED, routine: OTHER }] }),
    error,
  );
});
