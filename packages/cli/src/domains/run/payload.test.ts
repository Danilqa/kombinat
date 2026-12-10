import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';
import { makeRunRecord } from 'domains/run/mocks';

import { appendApprovedRun, appendChainedRun, appendPayload } from './payload';

test('the payload follows the prompt in a code fence', () => {
  assert.equal(
    appendPayload('Review the pull request.', '{"number":42}', 'webhook'),
    'Review the pull request.\n\nThis run was started by a webhook. Its request body:\n\n```\n{"number":42}\n```\n',
  );
});

test('the payload of a polled item is called an item, since no request brought it', () => {
  assert.equal(
    appendPayload('Review the pull request.', '{"number":42}', 'poll'),
    'Review the pull request.\n\nThis run was started by a poll. Its new item:\n\n```\n{"number":42}\n```\n',
  );
});

test('backticks in the payload cannot close its fence', () => {
  const prompt = appendPayload('Triage.', 'Run ```pnpm test``` and ````pnpm lint````\n', 'webhook');
  assert.ok(prompt.endsWith('\n`````\nRun ```pnpm test``` and ````pnpm lint````\n`````\n'));
});

test('a run started after another one gets its result after the prompt', () => {
  const run = makeRunRecord({
    id: runIdSchema.parse('20261006T020000Z-k3x9'),
    routine: routineNameSchema.parse('night-tasks'),
    status: 'succeeded',
    resultText: 'Opened #491 and #492.',
  });
  assert.equal(
    appendChainedRun('Review the new pull requests.', run),
    'Review the new pull requests.\n\nThis run started after run 20261006T020000Z-k3x9 of night-tasks ended as succeeded. Its result:\n\n```\nOpened #491 and #492.\n```\n',
  );
  assert.ok(
    appendChainedRun('Fix it.', {
      ...run,
      status: 'failed',
      resultText: null,
      error: 'Exit 1',
    }).endsWith('ended as failed. Its result:\n\n```\nExit 1\n```\n'),
  );
  assert.ok(
    appendChainedRun('Fix it.', { ...run, status: 'aborted', resultText: null }).endsWith(
      'ended as aborted. That run left no result.\n',
    ),
  );
});

test('a run started by an approval gets the result the person approved and their note', () => {
  const approval = {
    reviewedRun: {
      routine: routineNameSchema.parse('night-tasks'),
      id: runIdSchema.parse('20261006T020000Z-k3x9'),
    },
    result: 'Opened #491 and #492.',
    note: 'Merge #491 first.',
  };
  assert.equal(
    appendApprovedRun('Ship the pull requests.', approval),
    'Ship the pull requests.\n\nThis run started after a person approved the result of run 20261006T020000Z-k3x9 of night-tasks. The result they approved:\n\n```\nOpened #491 and #492.\n```\n\nTheir note for you:\n\n```\nMerge #491 first.\n```\n',
  );
  assert.equal(
    appendApprovedRun('Ship.', { ...approval, note: null }),
    'Ship.\n\nThis run started after a person approved the result of run 20261006T020000Z-k3x9 of night-tasks. The result they approved:\n\n```\nOpened #491 and #492.\n```\n',
  );
  assert.ok(
    appendApprovedRun('Ship.', { ...approval, result: '  ', note: null }).endsWith(
      'of night-tasks. That run left no result.\n',
    ),
  );
  assert.ok(
    appendApprovedRun('Ship.', { ...approval, result: null }).endsWith(
      'That run left no result.\n\nTheir note for you:\n\n```\nMerge #491 first.\n```\n',
    ),
  );
});
