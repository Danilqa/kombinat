import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decideUpdateSettings, getRunRetentionLabel } from './utils';

test('a retention reads as weeks, months or forever', () => {
  assert.equal(getRunRetentionLabel(null), 'Forever');
  assert.equal(getRunRetentionLabel(30), '1 month');
  assert.equal(getRunRetentionLabel(12), '12 days');
});

test('settings come from the body', () => {
  assert.deepEqual(decideUpdateSettings('{"runRetentionDays":7}'), {
    settings: { runRetentionDays: 7 },
  });
  assert.deepEqual(decideUpdateSettings('{"runRetentionDays":null}'), {
    settings: { runRetentionDays: null },
  });
});

test('a retention that is not a whole number of days answers 400', () => {
  const error = { status: 400, error: 'runRetentionDays must be a whole number of days or null' };
  assert.deepEqual(decideUpdateSettings('{"runRetentionDays":1.5}'), error);
  assert.deepEqual(decideUpdateSettings('{'), error);
});
