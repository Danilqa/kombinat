import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';

import type { ApprovalId } from 'domains/approval/ids';
import { checkIsOpenApproval, checkNeedsDecision } from 'domains/approval/labels';
import { getApprovals, sendApprovalDecision } from 'domains/approval/requests';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { api } from '@web-app/api';
import { getPollInterval, type PollingOptions } from '@web-app/polling';
import {
  APPROVALS_QUERY_KEY,
  QUERY_KEYS_OF_APPROVALS,
  invalidateQueryKeys,
} from '@web-app/query-keys';

function checkIsMoving(approval: Approval): boolean {
  return checkIsOpenApproval(approval) && !checkNeedsDecision(approval);
}

function toApprovalsQuery({ isPolling = false }: PollingOptions) {
  return queryOptions({
    queryKey: APPROVALS_QUERY_KEY,
    queryFn: () => getApprovals(api),
    refetchInterval: isPolling
      ? query => getPollInterval(query.state.data?.some(checkIsMoving) === true)
      : false,
  });
}

export function useApprovals(options: PollingOptions = {}) {
  return useQuery(toApprovalsQuery(options));
}

export function useSuspenseApprovals(options: PollingOptions = {}) {
  return useSuspenseQuery(toApprovalsQuery(options));
}

interface ApprovalDecisionVariables {
  id: ApprovalId;
  decision: ApprovalDecision;
  note: string;
}

export function useDecideApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, note }: ApprovalDecisionVariables) =>
      sendApprovalDecision(api, id, { decision, note }),
    onSettled: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_APPROVALS),
  });
}
