import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { makeRunRecord } from '../run/mocks';
import { buildChangesMessage, decideApproval, type ApprovalDecisionFacts } from './decision';
import { makeApprovalRecord } from './mocks';

const SHIP = routineNameSchema.parse('ship');

function toFacts(overrides: Partial<ApprovalDecisionFacts> = {}): ApprovalDecisionFacts {
  return {
    approval: makeApprovalRecord(),
    run: makeRunRecord({ status: 'succeeded', resumeCommand: 'claude --resume 7c1f' }),
    isNextRoutineEnabled: true,
    checkIsReviewedRoutineRunning: () => false,
    ...overrides,
  };
}

test('a body without one of the three decisions answers 400', () => {
  const error = { status: 400, error: 'The decision must be approve, ask_changes or decline' };
  assert.deepEqual(decideApproval('{"decision":"maybe"}', toFacts()), error);
  assert.deepEqual(decideApproval('{}', toFacts()), error);
  assert.deepEqual(decideApproval('not json', toFacts()), error);
});

test('an approval that is no longer waiting takes no decision', () => {
  for (const status of ['approved', 'declined'] as const) {
    const facts = toFacts({ approval: makeApprovalRecord({ status }) });
    for (const decision of ['approve', 'ask_changes', 'decline']) {
      assert.deepEqual(decideApproval(`{"decision":"${decision}","note":"Fix it"}`, facts), {
        status: 409,
        error: 'This approval is already decided',
      });
    }
  }
});

test('a decline needs no run, and its note is trimmed or null', () => {
  assert.deepEqual(decideApproval('{"decision":"decline"}', toFacts({ run: null })), {
    decision: 'decline',
    note: null,
  });
  assert.deepEqual(decideApproval('{"decision":"decline","note":"  Not this week "}', toFacts()), {
    decision: 'decline',
    note: 'Not this week',
  });
});

test('an approval of an ended run of a routine that is on starts the next routine', () => {
  assert.deepEqual(decideApproval('{"decision":"approve"}', toFacts()), {
    decision: 'approve',
    note: null,
  });
  assert.deepEqual(decideApproval('{"decision":"approve","note":"Ship on Monday"}', toFacts()), {
    decision: 'approve',
    note: 'Ship on Monday',
  });
});

test('an approval answers 409 when the run is gone or working, or the next routine is off', () => {
  const approve = '{"decision":"approve"}';
  assert.deepEqual(decideApproval(approve, toFacts({ run: null })), {
    status: 409,
    error: 'The run of review was deleted',
  });
  assert.deepEqual(
    decideApproval(approve, toFacts({ run: makeRunRecord({ status: 'running' }) })),
    {
      status: 409,
      error: 'review is still working, approve once it is done',
    },
  );
  assert.deepEqual(
    decideApproval(
      approve,
      toFacts({ run: makeRunRecord({ status: 'succeeded', replyPid: 4321 }) }),
    ),
    { status: 409, error: 'review is still working, approve once it is done' },
  );
  assert.deepEqual(decideApproval(approve, toFacts({ isNextRoutineEnabled: false })), {
    status: 409,
    error: 'ship is off, turn it on to approve',
  });
});

test('asking for changes sends the note to the run as a message that asks for the whole result', () => {
  assert.deepEqual(
    decideApproval('{"decision":"ask_changes","note":" Drop the second PR "}', toFacts()),
    {
      decision: 'ask_changes',
      note: 'Drop the second PR',
      message: buildChangesMessage(SHIP, 'Drop the second PR'),
    },
  );
  assert.equal(
    buildChangesMessage(SHIP, 'Drop the second PR'),
    'A person reviewed your result before it goes on to ship and asked for changes:\n\nDrop the second PR\n\nMake the changes, then give your whole result again, since ship gets only your last answer.',
  );
});

test('asking for changes needs a note, before it looks at the run', () => {
  for (const body of ['{"decision":"ask_changes"}', '{"decision":"ask_changes","note":"   "}']) {
    assert.deepEqual(decideApproval(body, toFacts({ run: null })), {
      status: 400,
      error: 'Say what to change',
    });
  }
});

test('asking for changes answers 409 when the run is gone, working, has no session or its routine runs', () => {
  const ask = '{"decision":"ask_changes","note":"Drop the second PR"}';
  assert.deepEqual(decideApproval(ask, toFacts({ run: null })), {
    status: 409,
    error: 'The run of review was deleted',
  });
  assert.deepEqual(decideApproval(ask, toFacts({ run: makeRunRecord({ status: 'waiting' }) })), {
    status: 409,
    error: 'review is still working, ask once it is done',
  });
  assert.deepEqual(
    decideApproval(
      ask,
      toFacts({
        run: makeRunRecord({ agent: 'command', status: 'succeeded', resumeCommand: null }),
      }),
    ),
    { status: 409, error: 'This command run has no session to continue' },
  );
  assert.deepEqual(decideApproval(ask, toFacts({ checkIsReviewedRoutineRunning: () => true })), {
    status: 409,
    error: 'review is running, ask once it is done',
  });
});

test('approving and declining do not ask whether the reviewed routine runs', () => {
  const facts = toFacts({
    checkIsReviewedRoutineRunning: () => assert.fail('checked whether review runs'),
  });
  assert.deepEqual(decideApproval('{"decision":"approve"}', facts), {
    decision: 'approve',
    note: null,
  });
  assert.deepEqual(decideApproval('{"decision":"decline"}', facts), {
    decision: 'decline',
    note: null,
  });
});
