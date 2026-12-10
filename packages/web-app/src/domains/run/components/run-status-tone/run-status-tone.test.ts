import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getRunStatusTone } from './run-status-tone';

test('a status has the tone of its outcome, and both kinds of failure share one', () => {
  assert.equal(getRunStatusTone('succeeded'), 'positive');
  assert.equal(getRunStatusTone('failed'), getRunStatusTone('timed_out'));
  assert.equal(getRunStatusTone('waiting'), getRunStatusTone('retrying'));
  assert.equal(getRunStatusTone('aborted'), 'ghost');
});
