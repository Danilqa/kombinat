import assert from 'node:assert/strict';
import { test } from 'node:test';

import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import {
  checkIsOpenApproval,
  checkNeedsDecision,
  getApprovalState,
  getApprovalStateLabel,
} from './labels';
import { makeApproval } from './mocks';

const RUN_9 = runIdSchema.parse('run-9');

test('a waiting approval is revising while its run works or replies', () => {
  assert.equal(getApprovalState(makeApproval()), 'waiting');
  assert.equal(
    getApprovalState(makeApproval({ run: makeRunRecord({ status: 'succeeded' }) })),
    'waiting',
  );
  assert.equal(
    getApprovalState(makeApproval({ run: makeRunRecord({ status: 'succeeded', replyPid: 4321 }) })),
    'revising',
  );
  assert.equal(
    getApprovalState(makeApproval({ run: makeRunRecord({ status: 'running' }) })),
    'revising',
  );
});

test('an approved approval is starting until it has the run it started', () => {
  const replying = makeRunRecord({ status: 'succeeded', replyPid: 4321 });
  assert.equal(getApprovalState(makeApproval({ status: 'approved', run: replying })), 'starting');
  assert.equal(
    getApprovalState(makeApproval({ status: 'approved', startedRunId: RUN_9 })),
    'approved',
  );
  assert.equal(getApprovalState(makeApproval({ status: 'declined', run: replying })), 'declined');
});

test('each state has a label', () => {
  assert.deepEqual(
    (['waiting', 'revising', 'starting', 'approved', 'declined'] as const).map(
      getApprovalStateLabel,
    ),
    ['Waiting for you', 'Revising', 'Approved, starting', 'Approved', 'Declined'],
  );
});

test('only a waiting approval whose run is done needs a decision, and it is open until it starts or is declined', () => {
  const waiting = makeApproval();
  const revising = makeApproval({ run: makeRunRecord({ status: 'running' }) });
  const starting = makeApproval({ status: 'approved' });
  const started = makeApproval({ status: 'approved', startedRunId: RUN_9 });
  const declined = makeApproval({ status: 'declined' });
  const approvals = [waiting, revising, starting, started, declined];
  assert.deepEqual(approvals.filter(checkNeedsDecision), [waiting]);
  assert.deepEqual(approvals.filter(checkIsOpenApproval), [waiting, revising, starting]);
});
