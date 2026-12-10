import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { approvalIdSchema } from './ids';
import type { Approval, ApprovalRecord } from './types';

export function makeApprovalRecord(overrides: Partial<ApprovalRecord> = {}): ApprovalRecord {
  return {
    id: approvalIdSchema.parse('approval-1'),
    nextRoutine: routineNameSchema.parse('ship'),
    reviewedRun: { routine: routineNameSchema.parse('review'), id: runIdSchema.parse('run-1') },
    requestedAt: '2026-10-06T11:30:00Z',
    status: 'waiting',
    feedback: [],
    note: null,
    decidedAt: null,
    result: null,
    startedRunId: null,
    ...overrides,
  };
}

export function makeApproval(overrides: Partial<Approval> = {}): Approval {
  return { ...makeApprovalRecord(), run: null, replyError: null, ...overrides };
}
