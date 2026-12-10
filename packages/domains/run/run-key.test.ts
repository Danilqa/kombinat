import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from './ids';
import { makeRunRecord } from './mocks';
import {
  checkIsFirstRun,
  checkIsSameRun,
  findFlowRunKeyOfRun,
  formatRunKey,
  parseRunKey,
  toFlowRunKey,
  toRunKey,
} from './run-key';

const NIGHT = { routine: routineNameSchema.parse('night-tasks'), id: runIdSchema.parse('n1') };

test('a run key is its routine and its id, written with a slash between them', () => {
  assert.equal(formatRunKey(NIGHT), 'night-tasks/n1');
  assert.deepEqual(parseRunKey('night-tasks/n1'), NIGHT);
  assert.deepEqual(parseRunKey('night-tasks/hammer-1215-03122026'), {
    routine: 'night-tasks',
    id: 'hammer-1215-03122026',
  });
});

test('a run key needs a routine, a slash and an id without another slash', () => {
  for (const text of ['night-tasks', '/n1', 'night-tasks/', 'night-tasks/n1/x', 'a b/n1', '']) {
    assert.equal(parseRunKey(text), null, text);
  }
});

test('the key of a run leaves its other fields out and matches the same routine and id only', () => {
  const run = makeRunRecord({ ...NIGHT, status: 'succeeded' });
  assert.deepEqual(toRunKey(run), NIGHT);
  assert.equal(checkIsSameRun(run, NIGHT), true);
  assert.equal(checkIsSameRun(NIGHT, { ...NIGHT, id: runIdSchema.parse('n2') }), false);
  assert.equal(
    checkIsSameRun(NIGHT, { ...NIGHT, routine: routineNameSchema.parse('review') }),
    false,
  );
});

test('a run belongs to its own flow run unless it names another', () => {
  const run = makeRunRecord({ ...NIGHT });
  const review = { routine: routineNameSchema.parse('review'), id: runIdSchema.parse('r1') };
  assert.deepEqual(toFlowRunKey(run), NIGHT);
  assert.deepEqual(toFlowRunKey({ ...review, flowRun: NIGHT }), NIGHT);
});

test('a first run is one that no chain started', () => {
  assert.equal(checkIsFirstRun(makeRunRecord({ trigger: 'schedule' })), true);
  assert.equal(checkIsFirstRun(makeRunRecord({ trigger: 'chain' })), false);
  assert.equal(checkIsFirstRun(makeRunRecord({ trigger: 'manual', startedAfter: NIGHT })), false);
});

test('a run is in the flow run it names, its own when it is a first run, or none', () => {
  const review = { routine: routineNameSchema.parse('review'), id: runIdSchema.parse('r1') };
  assert.deepEqual(
    findFlowRunKeyOfRun(makeRunRecord({ ...review, trigger: 'chain', flowRun: NIGHT })),
    NIGHT,
  );
  assert.deepEqual(findFlowRunKeyOfRun(makeRunRecord({ ...NIGHT, trigger: 'webhook' })), NIGHT);
  assert.equal(findFlowRunKeyOfRun(makeRunRecord({ ...review, trigger: 'chain' })), null);
});
