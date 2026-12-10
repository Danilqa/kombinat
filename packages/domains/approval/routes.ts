import { defineRoute } from 'utils/route';
import { okSchema } from 'utils/response';

import { approvalDecisionRequestSchema, approvalsSchema } from './schemas';

export const APPROVAL_ROUTES = {
  getApprovals: defineRoute({
    method: 'GET',
    path: '/api/approvals',
    body: null,
    response: approvalsSchema,
  }),
  decideApproval: defineRoute({
    method: 'POST',
    path: '/api/approvals/:id/decision',
    body: approvalDecisionRequestSchema,
    response: okSchema,
  }),
};
