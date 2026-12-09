import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkCanContinueRun, checkCanMessageRun, getActiveRunMessageTiming } from './messages';
import { makeRunRecord } from './mocks';

const RESUME_COMMAND = 'claude --resume 7c1f';

test('a run continues only with a resume command', () => {
  assert.equal(checkCanContinueRun({ resumeCommand: RESUME_COMMAND }), true);
  assert.equal(checkCanContinueRun({ resumeCommand: null }), false);
});

test('an active run takes a message as Claude works, after the run for Codex and never for a command', () => {
  assert.equal(getActiveRunMessageTiming('claude', 'while_working'), 'while_working');
  assert.equal(getActiveRunMessageTiming('claude', 'after_run'), 'after_run');
  assert.equal(getActiveRunMessageTiming('codex', 'while_working'), 'after_run');
  assert.equal(getActiveRunMessageTiming('command', 'while_working'), null);
});

test('an active run takes messages before its session starts, and an ended run needs its session', () => {
  assert.equal(checkCanMessageRun(makeRunRecord({ agent: 'claude', status: 'running' })), true);
  assert.equal(checkCanMessageRun(makeRunRecord({ agent: 'codex', status: 'waiting' })), true);
  assert.equal(checkCanMessageRun(makeRunRecord({ agent: 'command', status: 'running' })), false);
  assert.equal(
    checkCanMessageRun(makeRunRecord({ status: 'succeeded', resumeCommand: RESUME_COMMAND })),
    true,
  );
  assert.equal(checkCanMessageRun(makeRunRecord({ status: 'failed' })), false);
  assert.equal(
    checkCanMessageRun(makeRunRecord({ agent: 'command', status: 'succeeded', replyPid: 42 })),
    false,
  );
});
