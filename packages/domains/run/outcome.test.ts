import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRunRecord } from './mocks';
import {
  checkHasFindings,
  checkHasNothingToReport,
  classifyRunOutcome,
  getRunSummary,
} from './outcome';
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
});

test('only a succeeded run that reports something and was not blocked has findings', () => {
  const blocked = [{ tool: 'Bash', preview: 'git push', rules: [] }];
  const findings = Object.fromEntries(
    runStatusSchema.options.map(status => [
      status,
      checkHasFindings(makeRunRecord({ status, resultText: 'Opened 2 pull requests.' })),
    ]),
  );
  assert.deepEqual(findings, {
    running: false,
    waiting: false,
    retrying: false,
    succeeded: true,
    failed: false,
    timed_out: false,
    aborted: false,
  });
  const makeSucceededRun = (resultText: string | null) =>
    makeRunRecord({ status: 'succeeded', resultText });
  assert.equal(checkHasFindings(makeSucceededRun('Nothing to review.')), false);
  assert.equal(checkHasFindings(makeSucceededRun(null)), false);
  assert.equal(
    checkHasFindings({ ...makeSucceededRun('Opened 2 pull requests.'), blockedActions: blocked }),
    false,
  );
});

test('the summary of a run is the first line of its error or result, without a heading mark', () => {
  assert.equal(
    getRunSummary({ error: null, resultText: '\n## Opened 2 pull requests\nDetails' }),
    'Opened 2 pull requests',
  );
  assert.equal(
    getRunSummary({ error: 'Timed out after 30 min', resultText: 'Half done' }),
    'Timed out after 30 min',
  );
  assert.equal(getRunSummary({ error: null, resultText: null }), '');
});
