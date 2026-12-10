import { Badge, Process } from 'design-system';
import { Box } from 'design-system/primitives';
import { checkNeedsDecision } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import { getApprovalNote } from 'domains/routine/flow-labels';
import type { RoutineSummary } from 'domains/routine/types';
import { ApprovalItem } from '@web-app/domains/approval/components';

interface ApprovalRunStepProps {
  number: number;
  isBeforeStart: boolean;
  routines: RoutineSummary[];
  approvals: Approval[];
}

export function ApprovalRunStep({
  number,
  isBeforeStart,
  routines,
  approvals,
}: ApprovalRunStepProps) {
  if (approvals.length === 0) {
    return (
      <Process.Step>
        <Process.StepRow
          isDimmed
          number={number}
          title="Your approval"
          description={isBeforeStart ? 'Not part of this flow run' : 'Not reached'}
        />
      </Process.Step>
    );
  }
  return (
    <Process.Step>
      <Process.StepRow
        number={number}
        title="Your approval"
        description={getApprovalNote(routines)}
        aside={
          approvals.some(checkNeedsDecision) && <Badge variant="warning">Waiting for you</Badge>
        }
      />
      <Process.StepBody>
        <Box as="ul" divider="faint">
          {approvals.map(approval => (
            <Box key={approval.id} as="li" className="py-4 first:pt-1 last:pb-1">
              <ApprovalItem
                approval={approval}
                isNextRoutineEnabled={routines.some(
                  ({ name, enabled }) => name === approval.nextRoutine && enabled,
                )}
                hasSiblings={approvals.length > 1}
              />
            </Box>
          ))}
        </Box>
      </Process.StepBody>
    </Process.Step>
  );
}
