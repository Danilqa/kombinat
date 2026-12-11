import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import type { MessageItem } from '../transcript/types';
import {
  buildSentMessage,
  checkCanContinueRun,
  checkHasSentMessageArrived,
  checkCanMessageRun,
  decideRunMessage,
  getActiveRunMessageTiming,
  getNoSessionError,
  type RunMessageFacts,
} from './messages';
import { makeRunRecord } from './mocks';

const RESUME_COMMAND = 'claude --resume 7c1f';

function toDashboardMessage(key: string, text: string): MessageItem {
  return {
    kind: 'message',
    key,
    text,
    source: 'dashboard',
    timing: 'while_working',
    isQueued: false,
  };
}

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

const ROUTINE = routineNameSchema.parse('pr-review');

function toFacts(overrides: Partial<RunMessageFacts> = {}): RunMessageFacts {
  return {
    routine: ROUTINE,
    run: makeRunRecord({ status: 'succeeded', resumeCommand: RESUME_COMMAND }),
    checkIsRoutineRunning: () => false,
    ...overrides,
  };
}

test('a message to an active run waits in its queue, with the timing its agent allows', () => {
  assert.deepEqual(
    decideRunMessage('{"text":"Also #43"}', toFacts({ run: makeRunRecord({ status: 'running' }) })),
    { delivery: 'queue', text: 'Also #43', timing: 'while_working' },
  );
  assert.deepEqual(
    decideRunMessage(
      '{"text":"Also #43","timing":"while_working"}',
      toFacts({ run: makeRunRecord({ agent: 'codex', status: 'running' }) }),
    ),
    { delivery: 'queue', text: 'Also #43', timing: 'after_run' },
  );
});

test('a message to an ended run continues its session in a reply', () => {
  assert.deepEqual(decideRunMessage('{"text":"  Also #43 "}', toFacts()), {
    delivery: 'reply',
    text: 'Also #43',
  });
});

test('a message without text answers 400', () => {
  assert.deepEqual(decideRunMessage('{"text":"   "}', toFacts()), {
    status: 400,
    error: 'The message needs text',
  });
  assert.deepEqual(decideRunMessage('', toFacts()), {
    status: 400,
    error: 'The message needs text',
  });
});

test('a run without a session answers 409, active or not', () => {
  const error = { status: 409, error: 'This command run has no session to continue' };
  assert.deepEqual(getNoSessionError('command'), error);
  assert.deepEqual(
    decideRunMessage('{"text":"hi"}', toFacts({ run: makeRunRecord({ agent: 'command' }) })),
    error,
  );
  assert.deepEqual(
    decideRunMessage(
      '{"text":"hi"}',
      toFacts({ run: makeRunRecord({ agent: 'command', status: 'failed' }) }),
    ),
    error,
  );
});

test('a reply waits for the routine to stop running, which is checked last', () => {
  let checks = 0;
  const checkIsRoutineRunning = () => {
    checks += 1;
    return true;
  };
  decideRunMessage('{"text":"hi"}', toFacts({ run: makeRunRecord(), checkIsRoutineRunning }));
  assert.equal(checks, 0);
  assert.deepEqual(decideRunMessage('{"text":"hi"}', toFacts({ checkIsRoutineRunning })), {
    status: 409,
    error: 'pr-review is running, send the message once it is done',
  });
  assert.equal(checks, 1);
});

test('a sent message shows as the transcript will show it: queued for an active run, else delivered', () => {
  assert.deepEqual(
    buildSentMessage(
      makeRunRecord({ status: 'running' }),
      { text: ' Also #43 ', timing: 'after_run' },
      [],
    ).item,
    {
      kind: 'message',
      key: 'sent',
      text: 'Also #43',
      source: 'dashboard',
      timing: 'after_run',
      isQueued: true,
    },
  );
  assert.deepEqual(
    buildSentMessage(
      makeRunRecord({ status: 'succeeded' }),
      { text: 'Also #43', timing: 'while_working' },
      [],
    ).item,
    {
      kind: 'message',
      key: 'sent',
      text: 'Also #43',
      source: 'dashboard',
      timing: 'after_run',
      isQueued: false,
    },
  );
});

test('a sent message has arrived once the transcript holds one more of it than when it was sent', () => {
  const earlier = toDashboardMessage('message-1', 'Also #43');
  const sent = buildSentMessage(
    makeRunRecord({ status: 'running' }),
    { text: 'Also #43', timing: 'while_working' },
    [earlier],
  );

  assert.equal(checkHasSentMessageArrived([earlier], sent), false);
  assert.equal(
    checkHasSentMessageArrived([earlier, toDashboardMessage('queued-1', 'Also #42')], sent),
    false,
  );
  assert.equal(
    checkHasSentMessageArrived([earlier, toDashboardMessage('queued-1', 'Also #43')], sent),
    true,
  );
});
