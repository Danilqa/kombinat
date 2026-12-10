import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRunRecord } from '../run/mocks';
import { getFlowRunStateLabel, getFlowRunTitle } from './flow-run-state';

test('each flow run state has a label', () => {
  assert.deepEqual(
    (['needs_you', 'working', 'declined', 'done'] as const).map(getFlowRunStateLabel),
    ['Needs you', 'Working', 'Declined', 'Done'],
  );
});

test('a flow run is titled with the summary of its first run, or what that run is doing', () => {
  const start = makeRunRecord({ routine: makeRunRecord().routine, status: 'succeeded' });
  assert.equal(
    getFlowRunTitle({ start: { ...start, resultText: '## Opened #491\nAnd more' } }),
    'Opened #491',
  );
  assert.equal(getFlowRunTitle({ start: { ...start, status: 'running' } }), 'demo is running');
  assert.equal(getFlowRunTitle({ start }), 'demo has not reported yet');
});
