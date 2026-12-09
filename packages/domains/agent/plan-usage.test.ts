import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checkIsUsageLow,
  formatUsageLeft,
  getCapitalisedUsageLimitLabel,
  getCurrentUsageLimits,
  getMostUsedLimit,
  getUsageLimitLabel,
} from './plan-usage';

const NOW = Date.parse('2026-11-18T12:00:00Z');

test('a usage limit reads as its kind, capitalised where it starts a line', () => {
  assert.deepEqual((['session', 'week', 'other'] as const).map(getUsageLimitLabel), [
    '5-hour limit',
    'weekly limit',
    'usage limit',
  ]);
  assert.deepEqual((['session', 'week', 'other'] as const).map(getCapitalisedUsageLimitLabel), [
    '5-hour limit',
    'Weekly limit',
    'Usage limit',
  ]);
});

test('a usage limit past its reset is left out, since its new usage is unknown', () => {
  const limits = getCurrentUsageLimits(
    {
      updatedAt: '2026-11-18T06:00:00Z',
      session: { usedRatio: 0.9, resetsAt: '2026-11-18T10:00:00Z' },
      week: { usedRatio: 0.4, resetsAt: '2026-11-20T10:00:00Z' },
    },
    NOW,
  );
  assert.deepEqual(limits, [
    { label: 'Weekly limit', usedRatio: 0.4, resetsAt: '2026-11-20T10:00:00Z' },
  ]);
  assert.deepEqual(getCurrentUsageLimits(null, NOW), []);
});

test('the most used limit is the one that runs out first', () => {
  const limits = getCurrentUsageLimits(
    {
      updatedAt: '2026-11-18T11:00:00Z',
      session: { usedRatio: 0.12, resetsAt: '2026-11-18T14:00:00Z' },
      week: { usedRatio: 0.58, resetsAt: '2026-11-20T10:00:00Z' },
    },
    NOW,
  );
  assert.deepEqual(
    limits.map(limit => limit.label),
    ['5-hour limit', 'Weekly limit'],
  );
  assert.equal(getMostUsedLimit(limits)?.label, 'Weekly limit');
  assert.equal(getMostUsedLimit([]), undefined);
});

test('usage reads as the share left, which is low under 10%', () => {
  assert.equal(formatUsageLeft({ usedRatio: 0.12, resetsAt: '' }), '88%');
  assert.equal(formatUsageLeft({ usedRatio: 1.2, resetsAt: '' }), '0%');
  assert.equal(checkIsUsageLow({ usedRatio: 0.95, resetsAt: '' }), true);
  assert.equal(checkIsUsageLow({ usedRatio: 0.5, resetsAt: '' }), false);
});
