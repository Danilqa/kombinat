import { checkIsWaiting } from 'domains/approval/records';
import type { RunRecord } from 'domains/run/types';

import { deleteExpiredRuns } from '../run/retention';
import { readApprovals } from './storage';

export function deleteExpiredRunsOutsideReview(now = new Date()): RunRecord[] {
  const reviewedRuns = readApprovals()
    .filter(checkIsWaiting)
    .map(approval => approval.reviewedRun);
  return deleteExpiredRuns(now, reviewedRuns);
}
