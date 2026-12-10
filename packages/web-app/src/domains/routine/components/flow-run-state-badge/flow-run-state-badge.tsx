import { match } from 'ts-pattern';
import { Badge } from 'design-system';
import type { BadgeVariant } from 'design-system';
import { checkNeedsDecision, getApprovalStateLabel } from 'domains/approval/labels';
import { getFlowRunStateLabel } from 'domains/routine/flow-run-state';
import type { FlowRun, FlowRunState } from 'domains/routine/types';

type FlowRunStateBadgeSize = 'small' | 'medium';

function getStateVariant(state: FlowRunState): BadgeVariant {
  return match(state)
    .with('needs_you', (): BadgeVariant => 'warning')
    .with('working', (): BadgeVariant => 'info')
    .with('declined', (): BadgeVariant => 'ghost')
    .with('done', (): BadgeVariant => 'neutral')
    .exhaustive();
}

function getStateLabel({ approval, state }: FlowRun): string {
  return approval !== null && checkNeedsDecision(approval)
    ? getApprovalStateLabel('waiting')
    : getFlowRunStateLabel(state);
}

interface FlowRunStateBadgeProps {
  flowRun: FlowRun;
  size?: FlowRunStateBadgeSize;
}

export function FlowRunStateBadge({ flowRun, size = 'small' }: FlowRunStateBadgeProps) {
  return (
    <Badge variant={getStateVariant(flowRun.state)} size={size}>
      {getStateLabel(flowRun)}
    </Badge>
  );
}
