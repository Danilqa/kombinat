import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRunRecord } from './mocks';
import {
  checkHasRunEnded,
  checkHasRunFailed,
  checkIsRunActive,
  checkIsRunAtWork,
  checkIsRunWaiting,
  checkIsWaitingForSlot,
  getRetryTitle,
  getRunDurationMs,
  getWaitCountdownLabel,
} from './status';
import type { RunStatus } from './types';

const STATUSES: RunStatus[] = [
  'running',
  'waiting',
  'retrying',
  'succeeded',
  'failed',
  'timed_out',
  'aborted',
];

test('a run is active while it runs and while it replies to a message', () => {
  assert.equal(checkIsRunActive(makeRunRecord({ status: 'running' })), true);
  assert.equal(checkIsRunActive(makeRunRecord({ status: 'succeeded', replyPid: 42 })), true);
  assert.equal(checkIsRunActive(makeRunRecord({ status: 'failed' })), false);
});

test('a run that waits for a usage limit or its next attempt is active but not at work', () => {
  assert.equal(checkIsRunActive(makeRunRecord({ status: 'waiting' })), true);
  assert.equal(checkIsRunAtWork(makeRunRecord({ status: 'waiting' })), false);
  assert.equal(checkIsRunActive(makeRunRecord({ status: 'retrying' })), true);
  assert.equal(checkIsRunAtWork(makeRunRecord({ status: 'retrying' })), false);
  assert.equal(checkIsRunAtWork(makeRunRecord({ status: 'succeeded', replyPid: 42 })), true);
});

test('a run has ended once it stops running and waiting, even while it replies', () => {
  const ended = STATUSES.filter(status => checkHasRunEnded({ status }));
  assert.deepEqual(ended, ['succeeded', 'failed', 'timed_out', 'aborted']);
  assert.equal(checkHasRunEnded(makeRunRecord({ status: 'succeeded', replyPid: 42 })), true);
});

test('a run has failed when it ended in any other way than success', () => {
  const failed = STATUSES.filter(status => checkHasRunFailed({ status }));
  assert.deepEqual(failed, ['failed', 'timed_out', 'aborted']);
});

test('a running run lasts until now, and one that started after now has lasted nothing yet', () => {
  const startedAt = '2026-11-10T09:00:00.000Z';
  const now = Date.parse(startedAt);
  assert.equal(getRunDurationMs({ startedAt, endedAt: null }, now + 90_000), 90_000);
  assert.equal(getRunDurationMs({ startedAt, endedAt: null }, now - 700), 0);
});

test('the title of a retry names the attempt that stopped, the one at work or how the last ended', () => {
  const retry = { attempt: 2, attempts: 3 };
  assert.equal(
    getRetryTitle({ status: 'retrying' }, retry),
    'Attempt 1 of 3 stopped with an error',
  );
  assert.equal(getRetryTitle({ status: 'running' }, retry), 'Attempt 2 of 3 is running');
  assert.equal(
    getRetryTitle({ status: 'waiting' }, retry),
    'Attempt 2 of 3 is waiting for the limit to reset',
  );
  assert.equal(getRetryTitle({ status: 'failed' }, retry), 'Failed on attempt 2 of 3');
});

test('only a run that waits out a usage limit or its next attempt is waiting', () => {
  const waiting = STATUSES.filter(status => checkIsRunWaiting({ status }));
  assert.deepEqual(waiting, ['waiting', 'retrying']);
});

test('a waiting run waits for a slot once a minute has passed since the time it continues', () => {
  const wait = { continuesAt: '2026-10-06T12:00:00Z' };
  const continuesAt = Date.parse(wait.continuesAt);
  assert.equal(checkIsWaitingForSlot(wait, continuesAt - 1000), false);
  assert.equal(checkIsWaitingForSlot(wait, continuesAt + 60_000), false);
  assert.equal(checkIsWaitingForSlot(wait, continuesAt + 60_001), true);
});

test('a wait counts down to its time until 10 s before it, and then says nothing', () => {
  const wait = { continuesAt: '2026-10-06T12:00:00Z' };
  const continuesAt = Date.parse(wait.continuesAt);
  assert.equal(getWaitCountdownLabel(wait, continuesAt - 5 * 60_000), ', in 5 min.');
  assert.equal(getWaitCountdownLabel(wait, continuesAt - 10_001), ', in 10 sec.');
  assert.equal(getWaitCountdownLabel(wait, continuesAt - 10_000), '');
  assert.equal(getWaitCountdownLabel(wait, continuesAt + 60_001), '');
});
