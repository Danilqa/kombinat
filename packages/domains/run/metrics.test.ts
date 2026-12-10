import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getMetricLabel, getMetricsLabel } from './metrics';

test('a metric name shows in words, with its acronyms kept', () => {
  assert.equal(getMetricLabel('pullRequests'), 'Pull requests');
  assert.equal(getMetricLabel('issues_filed'), 'Issues filed');
  assert.equal(getMetricLabel('openPRs'), 'Open PRs');
  assert.equal(getMetricLabel('HTMLPagesFixed'), 'HTML pages fixed');
});

test('metrics show as their names in words with their numbers, in the order the run reported them', () => {
  assert.equal(
    getMetricsLabel({ pullRequests: 2, issuesFiled: 0, hours: 1.2345, lines: 12000 }),
    'Pull requests 2 · Issues filed 0 · Hours 1.23 · Lines 12,000',
  );
});
