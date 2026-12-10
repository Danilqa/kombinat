import { isMatching, match } from 'ts-pattern';

import { getApprovalState } from '../approval/labels';
import type { ApprovalState } from '../approval/labels';
import { checkIsWaiting } from '../approval/records';
import type { Approval } from '../approval/types';
import { getRunSummary } from '../run/outcome';
import { checkIsSameRun } from '../run/run-key';
import { checkIsRunActive } from '../run/status';
import type { RunRecord } from '../run/types';
import type { FlowRun, FlowRunState } from './types';

export interface FlowRunLinks {
  runs: RunRecord[];
  approvals: Approval[];
}

interface FlowRunFocus {
  approval: Approval | null;
  run: RunRecord | undefined;
}

function checkNeedsUser(run: RunRecord): boolean {
  const hasSucceeded = isMatching({ status: 'succeeded' }, run);
  return !checkIsRunActive(run) && (!hasSucceeded || run.blockedActions.length > 0);
}

function findApprovalInState(approvals: Approval[], state: ApprovalState): Approval | undefined {
  return approvals.find(approval => getApprovalState(approval) === state);
}

function findRunNeedingUser({ runs, approvals }: FlowRunLinks): RunRecord | undefined {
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

function toFocus(
  approval: Approval | undefined,
  runs: RunRecord[],
  run: RunRecord | undefined,
): FlowRunFocus {
  return approval === undefined
    ? { approval: null, run }
    : { approval, run: runs.find(candidate => checkIsSameRun(approval.reviewedRun, candidate)) };
}

export function findFlowRunFocus(
  state: FlowRunState,
  links: FlowRunLinks,
  furthest: RunRecord | undefined,
): FlowRunFocus {
  const { runs, approvals } = links;
  return match(state)
    .with('needs_you', () =>
      toFocus(findApprovalInState(approvals, 'waiting'), runs, findRunNeedingUser(links)),
    )
    .with('working', () => {
      const activeRun = runs.find(checkIsRunActive);
      const starting =
        activeRun === undefined ? findApprovalInState(approvals, 'starting') : undefined;
      return toFocus(starting, runs, activeRun);
    })
    .with('declined', () => toFocus(findApprovalInState(approvals, 'declined'), runs, furthest))
    .with('done', () => toFocus(undefined, runs, furthest))
    .exhaustive();
}

export function getFlowRunStateLabel(state: FlowRunState): string {
  return match(state)
    .with('needs_you', () => 'Needs you')
    .with('working', () => 'Working')
    .with('declined', () => 'Declined')
    .with('done', () => 'Done')
    .exhaustive();
}

export function getFlowRunTitle({ start }: Pick<FlowRun, 'start'>): string {
  return (
    getRunSummary(start) ||
    `${start.routine} ${checkIsRunActive(start) ? 'is running' : 'has not reported yet'}`
  );
}
