import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { InitItem, ToolItem } from './types';
import {
  checkIsSubagent,
  countToolSearchMatches,
  getAgentCwd,
  getHookLabel,
  getMessageLabel,
  getTurnsLabel,
} from './utils';

const makeInit = (key: string, cwd: string | null): InitItem => ({
  kind: 'init',
  key,
  model: null,
  cwd,
  toolCount: null,
  permissionMode: null,
});

test('the agent works in the folder its first init names, and in none when it names none', () => {
  const items = [makeInit('init-1', '/repo'), makeInit('init-2', '/other')];
  assert.equal(getAgentCwd({ eventCount: 2, items }), '/repo');
  assert.equal(getAgentCwd({ eventCount: 1, items: [makeInit('init-1', null)] }), null);
  assert.equal(getAgentCwd({ eventCount: 0, items: [] }), null);
});

test('a hook is labelled by its phase', () => {
  assert.equal(getHookLabel('before'), 'Before hook');
  assert.equal(getHookLabel('after'), 'After hook');
});

test('a message is labelled by its sender and by when the agent reads it', () => {
  const reply = { source: 'dashboard', timing: 'after_run', isQueued: false } as const;
  assert.equal(getMessageLabel(reply), null);
  assert.equal(getMessageLabel({ ...reply, source: 'webhook' }), 'From a webhook');
  assert.equal(getMessageLabel({ ...reply, source: 'poll' }), 'From a poll');
  assert.equal(getMessageLabel({ ...reply, isQueued: true }), 'Waits for the run to end');
  assert.equal(getMessageLabel({ ...reply, timing: 'while_working' }), 'Sent while it worked');
  assert.equal(
    getMessageLabel({ ...reply, timing: 'while_working', isQueued: true }),
    'Waits for its next step',
  );
});

test('a tool call counts the matches in its input and result, which only opening it shows', () => {
  const tool: ToolItem = {
    kind: 'tool',
    key: 'tool-1',
    id: 'toolu_1',
    name: 'Bash',
    input: { command: 'pnpm test' },
    preview: 'pnpm test',
    result: { content: '12 tests passed, pnpm test done', isError: false },
    isSubagent: false,
  };

  assert.equal(countToolSearchMatches(tool, 'pnpm test'), 2);
  assert.equal(countToolSearchMatches(tool, '"command": "pnpm'), 1);
  assert.equal(countToolSearchMatches(tool, 'TESTS PASSED'), 1);
  assert.equal(countToolSearchMatches(tool, 'Bash'), 0);
  assert.equal(
    countToolSearchMatches({ ...tool, input: undefined, result: null }, 'result yet'),
    1,
  );
});

test('one turn is singular, any other count or an unknown one is plural', () => {
  assert.equal(getTurnsLabel(1), 'turn');
  assert.equal(getTurnsLabel(49), 'turns');
  assert.equal(getTurnsLabel(0), 'turns');
  assert.equal(getTurnsLabel(null), 'turns');
});

test('only the text and tool calls that a subagent produced are of a subagent', () => {
  assert.equal(
    checkIsSubagent({ kind: 'text', key: 'a', text: 'Found it.', isSubagent: true }),
    true,
  );
  assert.equal(
    checkIsSubagent({ kind: 'text', key: 'b', text: 'Done.', isSubagent: false }),
    false,
  );
  assert.equal(checkIsSubagent(makeInit('c', null)), false);
});
