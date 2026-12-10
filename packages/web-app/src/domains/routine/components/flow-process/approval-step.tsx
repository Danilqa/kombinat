import { Badge, Process } from 'design-system';
import { Box } from 'design-system/primitives';
import { checkNeedsDecision } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import type { RoutineSummary } from 'domains/routine/types';
import { ApprovalItem } from '@web-app/domains/approval/components';
import { getApprovalNote } from './flow-labels';

interface ApprovalStepProps {
  number: number;
  routines: RoutineSummary[];
  approvals: Approval[];
}

export function ApprovalStep({ number, routines, approvals }: ApprovalStepProps) {
  const waitingCount = approvals.filter(checkNeedsDecision).length;
  return (
    <Process.Step>
      <Process.StepRow
        number={number}
        title="Your approval"
        description={getApprovalNote(routines)}
        aside={waitingCount > 0 && <Badge variant="warning">{waitingCount} waiting</Badge>}
      />
      {approvals.length > 0 && (
        <Process.StepBody>
          <Box as="ul" divider="faint">
            {approvals.map(approval => (
              <Box key={approval.id} as="li" className="py-4 first:pt-1 last:pb-1">
                <ApprovalItem
                  approval={approval}
                  isNextRoutineEnabled={routines.some(
                    ({ name, enabled }) => name === approval.nextRoutine && enabled,
                  )}
                />
              </Box>
            ))}
          </Box>
        </Process.StepBody>
      )}
    </Process.Step>
  );
}
