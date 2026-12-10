import { z } from 'zod';

export const approvalIdSchema = z.string().brand<'ApprovalId'>();

export type ApprovalId = z.infer<typeof approvalIdSchema>;
