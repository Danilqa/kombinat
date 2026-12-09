import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import {
  decideAllowBlockedActions,
  listBlockedRules,
  mergeBlockedActions,
  type AllowFacts,
} from './blocked-actions';
import { makeRunRecord } from './mocks';

test('merging blocked actions keeps one of each action and one of each rule', () => {
  const push = { tool: 'Bash', preview: 'git push', rules: ['Bash(git push *)'] };
  const forcePush = { tool: 'Bash', preview: 'git push --force', rules: ['Bash(git push *)'] };
  const fetch = {
    tool: 'WebFetch',
    preview: 'https://acme.dev',
    rules: ['WebFetch(domain:acme.dev)'],
  };

  const merged = mergeBlockedActions([push], [push, forcePush, fetch, forcePush]);

  assert.deepEqual(merged, [push, forcePush, fetch]);
  assert.deepEqual(mergeBlockedActions([], [push, push]), [push]);
  assert.deepEqual(listBlockedRules(merged), ['Bash(git push *)', 'WebFetch(domain:acme.dev)']);
});

const PUSH = { tool: 'Bash', preview: 'git push', rules: ['Bash(git push *)'] };

function toAllowFacts(overrides: Partial<AllowFacts> = {}): AllowFacts {
  return {
    routine: routineNameSchema.parse('pr-review'),
    run: makeRunRecord({
      status: 'succeeded',
      blockedActions: [PUSH],
      resumeCommand: 'claude --resume 7c1f',
    }),
    checkIsRoutineRunning: () => false,
    ...overrides,
  };
}

test('allowing blocked actions continues the run with their rules', () => {
  assert.deepEqual(decideAllowBlockedActions(toAllowFacts()), {
    rules: ['Bash(git push *)'],
    message:
      'These are allowed now: Bash(git push *). Try the actions that were blocked again, then finish the task.',
  });
});

test('a run without blocked actions or without a session answers 409', () => {
  assert.deepEqual(decideAllowBlockedActions(toAllowFacts({ run: makeRunRecord() })), {
    status: 409,
    error: 'This run has no blocked actions to allow',
  });
  assert.deepEqual(
    decideAllowBlockedActions(toAllowFacts({ run: makeRunRecord({ blockedActions: [PUSH] }) })),
    { status: 409, error: 'This claude run has no session to continue' },
  );
});

test('a routine that is running answers 409', () => {
  assert.deepEqual(decideAllowBlockedActions(toAllowFacts({ checkIsRoutineRunning: () => true })), {
    status: 409,
    error: 'pr-review is running, try again once it is done',
  });
});
