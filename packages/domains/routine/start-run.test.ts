import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import { decideStartRun, type StartRunFacts } from './start-run';

const FACTS: StartRunFacts = {
  routine: routineNameSchema.parse('pr-review'),
  runs: 3,
  maxParallel: 2,
  checkIsRunning: () => false,
};

test('a start without a body takes the runs of the routine', () => {
  assert.deepEqual(decideStartRun('', FACTS), { runs: 3, maxParallel: 2, prompt: null });
});

test('a start takes its runs, its pace and its prompt from the body', () => {
  assert.deepEqual(decideStartRun('{"prompt":"Only #42","runs":2,"maxParallel":1}', FACTS), {
    runs: 2,
    maxParallel: 1,
    prompt: 'Only #42',
  });
  assert.deepEqual(decideStartRun('{"runs":1}', FACTS), { runs: 1, maxParallel: 1, prompt: null });
});

test('a body that is not JSON of a prompt and run counts answers 400', () => {
  const error = {
    status: 400,
    error:
      "The body must be JSON, with a prompt that isn't blank and runs and maxParallel from 1 to 20",
  };
  assert.deepEqual(decideStartRun('{', FACTS), error);
  assert.deepEqual(decideStartRun('{"prompt":"  "}', FACTS), error);
  assert.deepEqual(decideStartRun('{"runs":21}', FACTS), error);
});

test('more runs at once than runs answers 400', () => {
  assert.deepEqual(decideStartRun('{"runs":2,"maxParallel":3}', FACTS), {
    status: 400,
    error: 'maxParallel must be at most runs, which is 2',
  });
});

test('a routine that is running answers 409, checked only after the body', () => {
  let checks = 0;
  const running = {
    ...FACTS,
    checkIsRunning: () => {
      checks += 1;
      return true;
    },
  };
  assert.deepEqual(decideStartRun('{"runs":2,"maxParallel":3}', running), {
    status: 400,
    error: 'maxParallel must be at most runs, which is 2',
  });
  assert.equal(checks, 0);
  assert.deepEqual(decideStartRun('', running), {
    status: 409,
    error: 'pr-review is already running',
  });
  assert.equal(checks, 1);
});
