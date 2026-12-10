import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appendMetrics, pickMetrics, splitMetricsBlock } from './metrics';

test('the prompt asks for the numbers by the names the routine sets', () => {
  const prompt = appendMetrics('Fix the flaky tests.', ['testsFixed', 'pullRequests']);
  assert.match(prompt, /^Fix the flaky tests\.\n\n## Metrics\n/);
  assert.match(prompt, /between a <run-metrics> line and a <\/run-metrics> line/);
  assert.match(prompt, /with these keys: testsFixed, pullRequests\./);
});

test('the numbers are the last block of the message and come out of it', () => {
  assert.deepEqual(
    splitMetricsBlock('Fixed two.\n\n<run-metrics>\n{"testsFixed": 2}\n</run-metrics>'),
    { text: 'Fixed two.', values: { testsFixed: 2 } },
  );
  assert.deepEqual(
    splitMetricsBlock(
      '<run-metrics>{"testsFixed": 1}</run-metrics>\nFixed two.\n<run-metrics>\n```json\n{"testsFixed": 2}\n```\n</run-metrics>\nBye',
    ),
    {
      text: '<run-metrics>{"testsFixed": 1}</run-metrics>\nFixed two.\nBye',
      values: { testsFixed: 2 },
    },
  );
});

test('a message without a whole block stays as it is, and a block that is not JSON gives nothing', () => {
  for (const text of ['Fixed two.', 'Fixed two.\n<run-metrics>\n{"testsFixed": 2}']) {
    assert.deepEqual(splitMetricsBlock(text), { text, values: null });
  }
  assert.deepEqual(splitMetricsBlock('Fixed two.\n<run-metrics>\ntwo\n</run-metrics>'), {
    text: 'Fixed two.',
    values: null,
  });
});

test('a run keeps only the numbers its routine names, in the order of the routine', () => {
  const values = { pullRequests: 1, testsFixed: 2.5, extra: 9, issuesFiled: '3', skipped: null };
  assert.deepEqual(
    Object.entries(
      pickMetrics(values, ['testsFixed', 'pullRequests', 'issuesFiled', 'skipped']) ?? {},
    ),
    [
      ['testsFixed', 2.5],
      ['pullRequests', 1],
    ],
  );
  assert.equal(pickMetrics({ extra: 9 }, ['testsFixed']), null);
  assert.equal(pickMetrics([1, 2], ['testsFixed']), null);
  assert.equal(pickMetrics(null, ['testsFixed']), null);
});
