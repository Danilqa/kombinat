import { match } from 'ts-pattern';

import { APPROVAL_NOT_FOUND_ERROR } from 'domains/approval/constants';
import { decideApproval } from 'domains/approval/decision';
import { approvalIdSchema } from 'domains/approval/ids';
import type { ApprovalId } from 'domains/approval/ids';
import { applyApprovalDecision, checkIsWaiting, keepLiveApprovals } from 'domains/approval/records';
import type { APPROVAL_ROUTES } from 'domains/approval/routes';
import type { Approval, ApprovalRecord } from 'domains/approval/types';
import type { RunKey, RunRecord } from 'domains/run/types';
import { checkIsApiError, failWith, ok, type ApiResponse } from 'utils/response';

import { readReviewedAnswer } from '../domains/approval/answer';
import { readApprovals, writeApprovals } from '../domains/approval/storage';
import { loadRoutines } from '../domains/routine/storage';
import type { Routine } from '../domains/routine/types';
import { checkIsRunning, startDetachedReply } from '../domains/run/launcher';
import { readRunRecord } from '../domains/run/storage';
import { startApprovedRuns } from '../domains/scheduler/tick';
import type { ApiHandlers } from './response';

function readReviewedRun({ routine, id }: RunKey): RunRecord | null {
  return readRunRecord(routine, id);
}

function listLiveApprovals(routines: Routine[]): ApprovalRecord[] {
  return keepLiveApprovals(readApprovals(), routines, run => readReviewedRun(run) !== null);
}

function toApproval(record: ApprovalRecord): Approval {
  const run = readReviewedRun(record.reviewedRun);
  if (!checkIsWaiting(record) || run === null) return { ...record, run, replyError: null };
  const { answer, replyError } = readReviewedAnswer(run);
  return { ...record, result: answer, run, replyError };
}

function getApprovals(): ApiResponse {
  return ok({ approvals: listLiveApprovals(loadRoutines()).map(toApproval) });
}

function decide(id: ApprovalId, body: Buffer): ApiResponse {
  const routines = loadRoutines();
  const records = listLiveApprovals(routines);
  const record = records.find(candidate => candidate.id === id);
  if (record === undefined) return failWith(APPROVAL_NOT_FOUND_ERROR);
  const run = readReviewedRun(record.reviewedRun);
  const nextRoutine = routines.find(routine => routine.name === record.nextRoutine);
  const reviewedRoutine = routines.find(routine => routine.name === record.reviewedRun.routine);
  const plan = decideApproval(body.toString('utf8'), {
    approval: record,
    run,
    isNextRoutineEnabled: nextRoutine?.enabled ?? false,
    checkIsReviewedRoutineRunning: () =>
      checkIsRunning({
        name: record.reviewedRun.routine,
        enabled: reviewedRoutine?.enabled ?? true,
      }),
  });
  if (checkIsApiError(plan)) return failWith(plan);
  const result = run === null ? null : readReviewedAnswer(run).answer;
  const decided = applyApprovalDecision(record, plan, result, new Date());
  writeApprovals(records.map(candidate => (candidate.id === id ? decided : candidate)));
  match(plan)
    .with({ decision: 'ask_changes' }, ({ message }) => {
      if (run !== null) startDetachedReply(run, { text: message, source: 'dashboard' });
    })
    .with({ decision: 'approve' }, () => {
      startApprovedRuns();
    })
    .with({ decision: 'decline' }, () => undefined)
    .exhaustive();
  return { status: 202, body: { ok: true } };
}

export const APPROVAL_HANDLERS: ApiHandlers<typeof APPROVAL_ROUTES> = {
  getApprovals: () => getApprovals(),
  decideApproval: ({ id }, context) => decide(approvalIdSchema.parse(id), context.request.body),
};
