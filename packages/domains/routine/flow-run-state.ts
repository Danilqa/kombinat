import { isMatching, match } from 'ts-pattern';

import { getApprovalState } from '../approval/labels';
import type { ApprovalState } from '../approval/labels';
import { checkIsWaiting } from '../approval/records';
import type { Approval } from '../approval/types';
import { checkIsSameRun } from '../run/run-key';
import { checkIsRunActive } from '../run/status';
import type { RunRecord } from '../run/types';
import type { FlowRunState } from './types';

export interface FlowRunLinks {
  runs: RunRecord[];
  approvals: Approval[];
}

function checkNeedsUser(run: RunRecord): boolean {
  const hasSucceeded = isMatching({ status: 'succeeded' }, run);
  return !checkIsRunActive(run) && (!hasSucceeded || run.blockedActions.length > 0);
}

function findApprovalInState(approvals: Approval[], state: ApprovalState): Approval | undefined {
  return approvals.find(approval => getApprovalState(approval) === state);
}

export function findRunNeedingUser({ runs, approvals }: FlowRunLinks): RunRecord | undefined {
  return runs.find(
    run =>
      checkNeedsUser(run) &&
      !approvals.some(
        approval => checkIsSameRun(approval.reviewedRun, run) && !checkIsWaiting(approval),
      ),
  );
}

export function getFlowRunState(links: FlowRunLinks): FlowRunState {
  const { runs, approvals } = links;
  if (
    findRunNeedingUser(links) !== undefined ||
    findApprovalInState(approvals, 'waiting') !== undefined
  ) {
    return 'needs_you';
  }
  if (runs.some(checkIsRunActive) || findApprovalInState(approvals, 'starting') !== undefined) {
    return 'working';
  }
  return findApprovalInState(approvals, 'declined') === undefined ? 'done' : 'declined';
}

export function findStateApproval(state: FlowRunState, links: FlowRunLinks): Approval | null {
  return (
    match(state)
      .with('needs_you', () => findApprovalInState(links.approvals, 'waiting'))
      .with('working', () =>
        links.runs.some(checkIsRunActive)
          ? undefined
          : findApprovalInState(links.approvals, 'starting'),
      )
      .with('declined', () => findApprovalInState(links.approvals, 'declined'))
      .with('done', () => undefined)
      .exhaustive() ?? null
  );
}
