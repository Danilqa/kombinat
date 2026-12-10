import { isMatching, match, P } from 'ts-pattern';

import { checkIsRunActive } from '../run/status';
import type { Approval } from './types';

export type ApprovalState = 'waiting' | 'revising' | 'starting' | 'approved' | 'declined';

export function getApprovalState(
  approval: Pick<Approval, 'status' | 'startedRunId' | 'run'>,
): ApprovalState {
  return match(approval)
    .with({ status: 'waiting' }, ({ run }): ApprovalState =>
      run !== null && checkIsRunActive(run) ? 'revising' : 'waiting',
    )
    .with({ status: 'approved', startedRunId: null }, (): ApprovalState => 'starting')
    .with({ status: 'approved' }, (): ApprovalState => 'approved')
    .with({ status: 'declined' }, (): ApprovalState => 'declined')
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
