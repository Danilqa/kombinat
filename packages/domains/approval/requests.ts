import { requestRoute, type Api } from 'utils/api';

import type { ApprovalId } from './ids';
import { APPROVAL_ROUTES } from './routes';
import type { Approval, ApprovalDecisionRequest } from './types';

export async function getApprovals(api: Api): Promise<Approval[]> {
  const route = APPROVAL_ROUTES.getApprovals;
  const { approvals } = await requestRoute(api, route, {}).json(route.response);
  return approvals;
}

export async function sendApprovalDecision(
  api: Api,
  id: ApprovalId,
  request: ApprovalDecisionRequest,
): Promise<void> {
  const route = APPROVAL_ROUTES.decideApproval;
  await requestRoute(api, route, { id }, { json: request }).json(route.response);
}
