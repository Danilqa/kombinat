import { Badge, Process } from 'design-system';
import { checkNeedsDecision } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import { getApprovalNote } from 'domains/routine/flow-labels';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineSummary } from 'domains/routine/types';
import { OpenApprovalRow } from './open-approval-row';

interface ApprovalStepProps {
  flow: RoutineName;
  number: number;
  routines: RoutineSummary[];
  approvals: Approval[];
}

export function ApprovalStep({ flow, number, routines, approvals }: ApprovalStepProps) {
  const waitingCount = approvals.filter(checkNeedsDecision).length;
  return (
    <Process.Step>
      <Process.StepRow
        number={number}
        title="Your approval"
        description={getApprovalNote(routines)}
        aside={waitingCount > 0 && <Badge variant="warning">{waitingCount} waiting</Badge>}
      />
      {approvals.map(approval => (
        <OpenApprovalRow key={approval.id} flow={flow} approval={approval} />
      ))}
    </Process.Step>
  );
}
