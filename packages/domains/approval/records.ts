import { isMatching, match } from 'ts-pattern';

import type { RoutineName } from '../routine/ids';
import type { RunId } from '../run/ids';
import { checkIsSameRun, toFlowRunKey, toRunKey } from '../run/run-key';
import type { RunKey } from '../run/types';
import { MAX_DECIDED_APPROVALS } from './constants';
import type { ApprovalId } from './ids';
import type { Approval, ApprovalDecisionPlan, ApprovalGate, ApprovalRecord } from './types';

export interface ApprovalRequest {
  id: ApprovalId;
  nextRoutine: RoutineName;
  reviewedRun: RunKey;
  requestedAt: string;
}

export function checkIsWaiting(approval: Pick<ApprovalRecord, 'status'>): boolean {
  return isMatching({ status: 'waiting' }, approval);
}

export function checkIsWaitingToStart(
  approval: Pick<ApprovalRecord, 'status' | 'startedRunId'>,
): boolean {
  return isMatching({ status: 'approved', startedRunId: null }, approval);
}

export function addApprovalRequest(
  records: ApprovalRecord[],
  { id, nextRoutine, reviewedRun, requestedAt }: ApprovalRequest,
): ApprovalRecord[] {
  const hasRequest = records.some(
    record => record.nextRoutine === nextRoutine && checkIsSameRun(record.reviewedRun, reviewedRun),
  );
  if (hasRequest) return records;
  return [
    ...records,
    {
      id,
      nextRoutine,
      reviewedRun: toRunKey(reviewedRun),
      requestedAt,
      status: 'waiting',
      feedback: [],
      note: null,
      decidedAt: null,
      result: null,
      startedRunId: null,
    },
  ];
}

export function applyApprovalDecision(
  record: ApprovalRecord,
  plan: ApprovalDecisionPlan,
  result: string | null,
  now: Date,
): ApprovalRecord {
  const at = now.toISOString();
  return match(plan)
    .with({ decision: 'ask_changes' }, ({ note }) => ({
      ...record,
      feedback: [...record.feedback, { text: note, at }],
    }))
    .with({ decision: 'approve' }, ({ note }): ApprovalRecord => ({
      ...record,
      status: 'approved',
      note,
      decidedAt: at,
      result,
    }))
    .with({ decision: 'decline' }, ({ note }): ApprovalRecord => ({
      ...record,
      status: 'declined',
      note,
      decidedAt: at,
      result,
    }))
    .exhaustive();
}

export function markApprovalStarted(
  records: ApprovalRecord[],
  id: ApprovalId,
  startedRunId: RunId,
): ApprovalRecord[] {
  return records.map(record => (record.id === id ? { ...record, startedRunId } : record));
}

function checkIsSettled(record: ApprovalRecord): boolean {
  return !checkIsWaiting(record) && !checkIsWaitingToStart(record);
}

export function keepLiveApprovals(
  records: ApprovalRecord[],
  gates: ApprovalGate[],
  checkHasRun: (run: RunKey) => boolean,
): ApprovalRecord[] {
  const live = records.filter(record => {
    if (checkIsSettled(record)) return true;
    const gate = gates.find(candidate => candidate.name === record.nextRoutine);
    if (gate === undefined) return false;
    if (checkIsWaitingToStart(record)) return true;
    return (
      gate.approval &&
      gate.startsAfter === record.reviewedRun.routine &&
      checkHasRun(record.reviewedRun)
    );
  });
  const settled = live.filter(checkIsSettled);
  const dropped = new Set(settled.slice(0, Math.max(0, settled.length - MAX_DECIDED_APPROVALS)));
  return live.filter(record => !dropped.has(record));
}

export function toApprovalFlowRunKey(approval: Pick<Approval, 'run' | 'reviewedRun'>): RunKey {
  return approval.run === null ? approval.reviewedRun : toFlowRunKey(approval.run);
}
