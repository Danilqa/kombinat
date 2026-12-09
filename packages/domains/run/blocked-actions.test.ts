import assert from 'node:assert/strict';
import { test } from 'node:test';

import { listBlockedRules, mergeBlockedActions } from './blocked-actions';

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
