import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ApprovalId } from 'domains/approval/ids';
import { getApprovalState } from 'domains/approval/labels';
import { getApprovals, sendApprovalDecision } from 'domains/approval/requests';
import type { Approval, ApprovalDecision } from 'domains/approval/types';
import { api } from '@web-app/api';
import { getPollInterval, type PollingOptions } from '@web-app/polling';
import {
  APPROVALS_QUERY_KEY,
  QUERY_KEYS_OF_APPROVALS,
  invalidateQueryKeys,
} from '@web-app/query-keys';

function checkHasMovingApproval(approvals: Approval[] | undefined): boolean {
  return (
    approvals?.some(approval => ['revising', 'starting'].includes(getApprovalState(approval))) ===
    true
  );
}

export function useApprovals({ isPolling = false }: PollingOptions = {}) {
  return useQuery({
    queryKey: APPROVALS_QUERY_KEY,
    queryFn: () => getApprovals(api),
    refetchInterval: isPolling
      ? query => getPollInterval(checkHasMovingApproval(query.state.data))
      : false,
  });
}

interface ApprovalDecisionVariables {
  id: ApprovalId;
  decision: ApprovalDecision;
  note: string;
}

export function useDecideApproval(onDecided: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, note }: ApprovalDecisionVariables) =>
      sendApprovalDecision(api, id, { decision, note }),
    onSuccess: async () => {
      onDecided();
      await invalidateQueryKeys(queryClient, QUERY_KEYS_OF_APPROVALS);
    },
  });
}
