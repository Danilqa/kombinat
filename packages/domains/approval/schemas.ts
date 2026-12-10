import { z } from 'zod';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { runRecordSchema } from '../run/schemas';
import { approvalIdSchema } from './ids';

const approvalStatusSchema = z.enum(['waiting', 'approved', 'declined']);

export const approvalDecisionSchema = z.enum(['approve', 'ask_changes', 'decline']);

export const reviewedRunKeySchema = z.object({ routine: routineNameSchema, id: runIdSchema });

const approvalFeedbackSchema = z.object({ text: z.string(), at: z.string() });

export const approvalRecordSchema = z.object({
  id: approvalIdSchema,
  nextRoutine: routineNameSchema,
  reviewedRun: reviewedRunKeySchema,
  requestedAt: z.string(),
  status: approvalStatusSchema,
  feedback: z.array(approvalFeedbackSchema),
  note: z.string().nullable(),
  decidedAt: z.string().nullable(),
  result: z.string().nullable(),
  startedRunId: runIdSchema.nullable(),
});

export const approvalsFileSchema = z.object({ approvals: z.array(approvalRecordSchema) });

export const approvalSchema = approvalRecordSchema.extend({ run: runRecordSchema.nullable() });

export const approvalsSchema = z.object({ approvals: z.array(approvalSchema) });

export const approvalDecisionRequestSchema = z.object({
  decision: approvalDecisionSchema,
  note: z.string().trim().default(''),
});
