import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMatching } from 'ts-pattern';

import { makeRunRecord } from './mocks';
import { checkHasFindings, checkHasNothingToReport, classifyRunOutcome } from './outcome';
import { runStatusSchema } from './schemas';
import type { RunOutcome, RunStatus } from './types';

test('a result reports nothing when it starts with the word no or nothing', () => {
  assert.equal(checkHasNothingToReport('Nothing to report.'), true);
  assert.equal(checkHasNothingToReport('**No** pull requests wait for my review.'), true);
  assert.equal(checkHasNothingToReport('Notified #product about 3 signals.'), false);
  assert.equal(checkHasNothingToReport('Fixed #331. No tests failed.'), false);
});

test('only a succeeded run that was not blocked has findings or is quiet, every other one needs a look', () => {
  const blocked = [{ tool: 'Bash', preview: 'git push', rules: [] }];
  const classify = (status: RunStatus): RunOutcome[] => [
    classifyRunOutcome(makeRunRecord({ status, resultText: 'Opened 2 pull requests.' })),
    classifyRunOutcome(makeRunRecord({ status, resultText: 'Nothing to review.' })),
    classifyRunOutcome(makeRunRecord({ status, resultText: null })),
    classifyRunOutcome(
      makeRunRecord({ status, resultText: 'Opened 2 pull requests.', blockedActions: blocked }),
    ),
  ];
  const outcomes = Object.fromEntries(
    runStatusSchema.options.map(status => [status, classify(status)]),
  );

  assert.deepEqual(outcomes, {
    running: ['needs_look', 'needs_look', 'needs_look', 'needs_look'],
    waiting: ['needs_look', 'needs_look', 'needs_look', 'needs_look'],
    retrying: ['needs_look', 'needs_look', 'needs_look', 'needs_look'],
    succeeded: ['findings', 'quiet', 'quiet', 'needs_look'],
    failed: ['needs_look', 'needs_look', 'needs_look', 'needs_look'],
    timed_out: ['needs_look', 'needs_look', 'needs_look', 'needs_look'],
    aborted: ['needs_look', 'needs_look', 'needs_look', 'needs_look'],
  });
  for (const status of runStatusSchema.options) {
    const run = makeRunRecord({ status, resultText: 'Opened 2 pull requests.' });
    assert.equal(checkHasFindings(run), isMatching('findings', classifyRunOutcome(run)));
  }
});
