import { isMatching, match, P } from 'ts-pattern';

import { checkIsRunActive } from '../run/status';
import { checkIsWaiting, checkIsWaitingToStart } from './records';
import type { Approval } from './types';

export type ApprovalState = 'waiting' | 'revising' | 'starting' | 'approved' | 'declined';

export function getApprovalState(
  approval: Pick<Approval, 'status' | 'startedRunId' | 'run'>,
): ApprovalState {
  if (checkIsWaiting(approval)) {
    return approval.run !== null && checkIsRunActive(approval.run) ? 'revising' : 'waiting';
  }
  if (checkIsWaitingToStart(approval)) return 'starting';
  return match(approval.status)
    .with('approved', (): ApprovalState => 'approved')
    .with('declined', (): ApprovalState => 'declined')
    .with('waiting', (): ApprovalState => 'waiting')
    .exhaustive();
}

export function getApprovalStateLabel(state: ApprovalState): string {
  return match(state)
    .with('waiting', () => 'Waiting for you')
    .with('revising', () => 'Revising')
    .with('starting', () => 'Approved, starting')
    .with('approved', () => 'Approved')
    .with('declined', () => 'Declined')
    .exhaustive();
}

export function checkNeedsDecision(
  approval: Pick<Approval, 'status' | 'startedRunId' | 'run'>,
): boolean {
  return isMatching('waiting', getApprovalState(approval));
}

export function checkIsOpenApproval(
  approval: Pick<Approval, 'status' | 'startedRunId' | 'run'>,
): boolean {
  return isMatching(P.union('waiting', 'revising', 'starting'), getApprovalState(approval));
}
