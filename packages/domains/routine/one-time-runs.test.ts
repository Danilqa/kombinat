import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import {
  decideCancelOneTimeRun,
  decideScheduleOneTimeRun,
  type OneTimeRunFacts,
} from './one-time-runs';

const ROUTINE = routineNameSchema.parse('nightly-report');
const OTHER = routineNameSchema.parse('pr-review');
const NOW = new Date('2026-12-09T14:00:00.000Z');
const TONIGHT = '2026-12-10T02:00:00.000Z';

const FACTS: OneTimeRunFacts = {
  routine: ROUTINE,
  isEnabled: true,
  oneTimeRuns: [{ routine: OTHER, at: TONIGHT }],
  now: NOW,
};

const BODY_ERROR = { status: 400, error: 'The body must be JSON with an ISO time in at' };

test('a one-time run is added to the runs, in time order', () => {
  assert.deepEqual(decideScheduleOneTimeRun('{"at":"2026-12-10T01:00:00+01:00"}', FACTS), {
    oneTimeRuns: [
      { routine: ROUTINE, at: '2026-12-10T00:00:00.000Z' },
      { routine: OTHER, at: TONIGHT },
    ],
  });
});

test('a one-time run needs an ISO time in its body', () => {
  assert.deepEqual(decideScheduleOneTimeRun('{"at":"tonight"}', FACTS), BODY_ERROR);
  assert.deepEqual(decideScheduleOneTimeRun('', FACTS), BODY_ERROR);
});

test('a disabled routine answers 409', () => {
  assert.deepEqual(
    decideScheduleOneTimeRun(`{"at":"${TONIGHT}"}`, { ...FACTS, isEnabled: false }),
    {
      status: 409,
      error: 'nightly-report is disabled, set enabled: true in its frontmatter',
    },
  );
});

test('a time in the past answers 400 with the rule it breaks', () => {
  assert.deepEqual(decideScheduleOneTimeRun('{"at":"2026-12-09T13:00:00Z"}', FACTS), {
    status: 400,
    error: 'Choose a time in the future',
  });
});

test('a cancelled one-time run leaves the runs', () => {
  assert.deepEqual(
    decideCancelOneTimeRun(`{"at":"${TONIGHT}"}`, {
      routine: OTHER,
      oneTimeRuns: FACTS.oneTimeRuns,
    }),
    { oneTimeRuns: [] },
  );
});

test('cancelling needs an ISO time, and a time the routine has', () => {
  assert.deepEqual(decideCancelOneTimeRun('{}', FACTS), BODY_ERROR);
  assert.deepEqual(decideCancelOneTimeRun(`{"at":"${TONIGHT}"}`, FACTS), {
    status: 404,
    error: 'nightly-report has no run scheduled at that time, it may have started already',
  });
});
