import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Badge, Icon, Process, RelativeTime } from 'design-system';
import { Text } from 'design-system/primitives';
import {
  checkNeedsDecision,
  getApprovalState,
  getApprovalStateLabel,
} from 'domains/approval/labels';
import { toApprovalFlowRunKey } from 'domains/approval/records';
import type { Approval } from 'domains/approval/types';
import type { RoutineName } from 'domains/routine/ids';
import { getRunSummary } from 'domains/run/outcome';
import { getFlowRunPath } from '@web-app/paths';

interface OpenApprovalRowProps {
  flow: RoutineName;
  approval: Approval;
}

export function OpenApprovalRow({ flow, approval }: OpenApprovalRowProps) {
  const summary = getRunSummary({ error: null, resultText: approval.result }) || 'No result';
  return (
    <Process.StepRow
      asChild
      title={summary}
      aside={
        <>
          {/* The time comes first, so its width, which changes as it counts up, moves no badge. */}
          <Text variant="body-sm" tone="muted">
            <RelativeTime iso={approval.run?.endedAt ?? approval.requestedAt} />
          </Text>
          {!checkNeedsDecision(approval) && (
            <Badge size="small">{getApprovalStateLabel(getApprovalState(approval))}</Badge>
          )}
          <Icon icon={ChevronRight} size="sm" tone="faint" />
        </>
      }
    >
      <Link to={getFlowRunPath(flow, toApprovalFlowRunKey(approval))} />
    </Process.StepRow>
  );
}
