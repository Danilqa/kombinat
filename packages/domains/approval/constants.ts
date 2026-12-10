import { toApiError } from 'utils/response';

export const MAX_DECIDED_APPROVALS = 100;

export const APPROVAL_NOT_FOUND_ERROR = toApiError(404, 'Approval not found');
