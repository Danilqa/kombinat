import type { z } from 'zod';

import type { RoutineName } from '../routine/ids';
import type {
  approvalDecisionRequestSchema,
  approvalDecisionSchema,
  approvalRecordSchema,
  approvalSchema,
  reviewedRunKeySchema,
} from './schemas';

export type ApprovalDecision = z.infer<typeof approvalDecisionSchema>;
export type ReviewedRunKey = z.infer<typeof reviewedRunKeySchema>;
export type ApprovalRecord = z.infer<typeof approvalRecordSchema>;
export type Approval = z.infer<typeof approvalSchema>;
export type ApprovalDecisionRequest = z.input<typeof approvalDecisionRequestSchema>;

export interface ApprovalGate {
  name: RoutineName;
  startsAfter: RoutineName | null;
  approval: boolean;
}

interface ApproveDecisionPlan {
  decision: 'approve';
  note: string | null;
}

interface DeclineDecisionPlan {
  decision: 'decline';
  note: string | null;
}

interface AskChangesDecisionPlan {
  decision: 'ask_changes';
  note: string;
  message: string;
}

export type ApprovalDecisionPlan =
  ApproveDecisionPlan | DeclineDecisionPlan | AskChangesDecisionPlan;
