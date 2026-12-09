import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRunRecord } from './mocks';
import { decideWaitAction } from './wait-action';

const WAITING = makeRunRecord({ status: 'waiting' });

test('a waiting run whose runner is alive takes continue and stop', () => {
  assert.deepEqual(decideWaitAction('continue', { run: WAITING, isRunnerAlive: true }), {
    action: 'continue',
  });
  assert.deepEqual(
    decideWaitAction('stop', { run: makeRunRecord({ status: 'retrying' }), isRunnerAlive: true }),
    { action: 'stop' },
  );
});

test('another action is not a route, so it answers 404', () => {
  assert.deepEqual(decideWaitAction('pause', { run: WAITING, isRunnerAlive: true }), {
    status: 404,
    error: 'Not found',
  });
});

test('a run that does not wait, or whose runner is gone, answers 409', () => {
  const error = { status: 409, error: 'This run is not waiting for a usage limit or a retry' };
  assert.deepEqual(
    decideWaitAction('continue', { run: makeRunRecord(), isRunnerAlive: true }),
    error,
  );
  assert.deepEqual(decideWaitAction('continue', { run: WAITING, isRunnerAlive: false }), error);
});
