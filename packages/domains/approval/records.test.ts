import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema, type RoutineName } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import { MAX_DECIDED_APPROVALS } from './constants';
import { approvalIdSchema, type ApprovalId } from './ids';
import { makeApproval, makeApprovalRecord } from './mocks';
import {
  addApprovalRequest,
  applyApprovalDecision,
  checkIsWaiting,
  checkIsWaitingToStart,
  keepLiveApprovals,
  markApprovalStarted,
  toApprovalFlowRunKey,
} from './records';
import type { RunKey } from '../run/types';
import type { ApprovalGate, ApprovalRecord } from './types';

const name = (value: string): RoutineName => routineNameSchema.parse(value);
const approvalId = (value: string): ApprovalId => approvalIdSchema.parse(value);
const reviewed = (id: string): RunKey => ({
  routine: name('review'),
  id: runIdSchema.parse(id),
});

const SHIP_GATE: ApprovalGate = { name: name('ship'), startsAfter: name('review'), approval: true };
const NOW = new Date('2026-10-06T12:00:00Z');

test('a request waits for a decision, and the same routine and run are requested once', () => {
  const request = {
    id: approvalId('a1'),
    nextRoutine: name('ship'),
    reviewedRun: reviewed('run-1'),
    requestedAt: '2026-10-06T11:30:00Z',
  };
  const records = addApprovalRequest([], request);
  assert.deepEqual(records, [makeApprovalRecord({ id: approvalId('a1') })]);

  assert.equal(addApprovalRequest(records, { ...request, id: approvalId('a2') }), records);
  assert.deepEqual(
    addApprovalRequest(records, {
      ...request,
      id: approvalId('a3'),
      nextRoutine: name('notes'),
    }).map(record => [record.id, record.nextRoutine]),
    [
      ['a1', 'ship'],
      ['a3', 'notes'],
    ],
  );
  assert.deepEqual(
    addApprovalRequest(records, {
      ...request,
      id: approvalId('a4'),
      reviewedRun: reviewed('run-2'),
    }).map(record => record.id),
    ['a1', 'a4'],
  );
});

test('a request keeps only the key of the reviewed run', () => {
  const reviewedRun = { ...reviewed('run-1'), status: 'succeeded' };
  const [record] = addApprovalRequest([], {
    id: approvalId('a1'),
    nextRoutine: name('ship'),
    reviewedRun,
    requestedAt: '2026-10-06T11:30:00Z',
  });
  assert.deepEqual(record?.reviewedRun, reviewed('run-1'));
});

test('asking for changes adds the note to the feedback and leaves the approval waiting', () => {
  const record = makeApprovalRecord({
    feedback: [{ text: 'Shorter', at: '2026-10-06T11:40:00Z' }],
  });
  const asked = applyApprovalDecision(
    record,
    { decision: 'ask_changes', note: 'Drop the second PR', message: 'Please change it' },
    'Opened #491',
    NOW,
  );
  assert.deepEqual(asked, {
    ...record,
    feedback: [
      { text: 'Shorter', at: '2026-10-06T11:40:00Z' },
      { text: 'Drop the second PR', at: NOW.toISOString() },
    ],
  });
});

test('approving and declining settle the approval with the note, the time and the result', () => {
  const record = makeApprovalRecord();
  assert.deepEqual(
    applyApprovalDecision(record, { decision: 'approve', note: 'Ship it' }, 'Opened #491', NOW),
    {
      ...record,
      status: 'approved',
      note: 'Ship it',
      decidedAt: NOW.toISOString(),
      result: 'Opened #491',
    },
  );
  assert.deepEqual(applyApprovalDecision(record, { decision: 'decline', note: null }, null, NOW), {
    ...record,
    status: 'declined',
    note: null,
    decidedAt: NOW.toISOString(),
    result: null,
  });
});

test('an approved approval waits to start until it is marked with the run it started', () => {
  const approved = makeApprovalRecord({ id: approvalId('a1'), status: 'approved' });
  const other = makeApprovalRecord({ id: approvalId('a2'), status: 'approved' });
  assert.equal(checkIsWaitingToStart(approved), true);
  assert.equal(checkIsWaiting(approved), false);

  const [started, untouched] = markApprovalStarted(
    [approved, other],
    approvalId('a1'),
    runIdSchema.parse('run-9'),
  );
  assert.ok(started);
  assert.equal(started.startedRunId, 'run-9');
  assert.equal(untouched, other);
  assert.equal(checkIsWaitingToStart(started), false);
  assert.equal(checkIsWaitingToStart(makeApprovalRecord()), false);
});

test('a waiting approval is dropped once its routine is gone, loses approval or starts after another', () => {
  const waiting = makeApprovalRecord();
  const keep = (gates: ApprovalGate[]) => keepLiveApprovals([waiting], gates, () => true);

  assert.deepEqual(keep([SHIP_GATE]), [waiting]);
  assert.deepEqual(keep([]), []);
  assert.deepEqual(keep([{ ...SHIP_GATE, approval: false }]), []);
  assert.deepEqual(keep([{ ...SHIP_GATE, startsAfter: name('build') }]), []);
  assert.deepEqual(keep([{ ...SHIP_GATE, startsAfter: null }]), []);
});

test('a waiting approval is dropped once its run is gone', () => {
  const waiting = makeApprovalRecord();
  const checked: RunKey[] = [];
  const kept = keepLiveApprovals([waiting], [SHIP_GATE], run => {
    checked.push(run);
    return false;
  });
  assert.deepEqual(kept, []);
  assert.deepEqual(checked, [reviewed('run-1')]);
});

test('an approved approval that has not started stays while its routine exists, whatever it says now', () => {
  const approved = makeApprovalRecord({ status: 'approved' });
  const keep = (gates: ApprovalGate[]) => keepLiveApprovals([approved], gates, () => false);

  assert.deepEqual(keep([{ ...SHIP_GATE, approval: false, startsAfter: null }]), [approved]);
  assert.deepEqual(keep([]), []);
});

test('settled approvals stay without their routine or run, the newest of them up to the cap', () => {
  const settled = Array.from({ length: MAX_DECIDED_APPROVALS + 2 }, (_, index): ApprovalRecord =>
    makeApprovalRecord({
      id: approvalId(`settled-${index}`),
      status: index % 2 === 0 ? 'declined' : 'approved',
      startedRunId: index % 2 === 0 ? null : runIdSchema.parse(`run-${index}`),
    }),
  );
  const waiting = makeApprovalRecord({ id: approvalId('waiting') });
  const records = [...settled.slice(0, 1), waiting, ...settled.slice(1)];

  const kept = keepLiveApprovals(records, [], () => false);
  assert.deepEqual(
    kept.map(record => record.id),
    settled.slice(2).map(record => record.id),
  );

  const live = keepLiveApprovals(records, [SHIP_GATE], () => true);
  assert.equal(live.length, MAX_DECIDED_APPROVALS + 1);
  assert.deepEqual(
    live.slice(0, 2).map(record => record.id),
    ['waiting', 'settled-2'],
  );
});

test('an approval belongs to the flow run of its run, or to the run itself once that is gone', () => {
  const flowRun = { routine: name('build'), id: runIdSchema.parse('b1') };
  const approval = makeApproval();
  assert.deepEqual(toApprovalFlowRunKey(approval), reviewed('run-1'));
  assert.deepEqual(
    toApprovalFlowRunKey({ ...approval, run: makeRunRecord({ ...reviewed('run-1'), flowRun }) }),
    flowRun,
  );
  assert.deepEqual(
    toApprovalFlowRunKey({ ...approval, run: makeRunRecord(reviewed('run-1')) }),
    reviewed('run-1'),
  );
});
