import type { Approval } from 'domains/approval/types';
import { getRunSummary } from 'domains/run/outcome';

export function getApprovalTitle(approval: Pick<Approval, 'result' | 'reviewedRun'>): string {
  return (
    getRunSummary({ error: null, resultText: approval.result }) || approval.reviewedRun.routine
  );
}
