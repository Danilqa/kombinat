import { match } from 'ts-pattern';
import { Process } from 'design-system';
import { checkIsOpenApproval } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import { listFlowApprovals, listFlowStages } from 'domains/routine/flows';
import type { Flow, FlowStage, RoutineSummary } from 'domains/routine/types';
import { ApprovalStep } from './approval-step';
import { FlowTrigger } from './flow-trigger';
import { RoutinesStep } from './routines-step';

function listOpenStageApprovals(
  stage: FlowStage<RoutineSummary>,
  approvals: Approval[],
): Approval[] {
  return approvals
    .filter(
      approval =>
        stage.routines.some(({ name }) => name === approval.nextRoutine) &&
        checkIsOpenApproval(approval),
    )
    .toSorted((a, b) => b.requestedAt.localeCompare(a.requestedAt));
}

interface FlowProcessProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
}

export function FlowProcess({ flow, approvals }: FlowProcessProps) {
  const [start] = flow.steps[0] ?? [];
  const flowApprovals = listFlowApprovals(flow, approvals);
  return (
    <Process.Root>
      <Process.Label>Trigger</Process.Label>
      {start !== undefined && <FlowTrigger routine={start} />}
      <Process.Connector variant="dotted" label={<Process.Label>Steps</Process.Label>} />
      <Process.Steps aria-label={`Steps of ${flow.start}`}>
        {listFlowStages(flow).map((stage, index) =>
          match(stage)
            .with({ kind: 'approval' }, ({ routines }) => (
              <ApprovalStep
                key={`approval-${index}`}
                flow={flow.start}
                number={index + 1}
                routines={routines}
                approvals={listOpenStageApprovals(stage, flowApprovals)}
              />
            ))
            .with({ kind: 'routines' }, ({ routines }) => (
              <RoutinesStep key={`routines-${index}`} number={index + 1} routines={routines} />
            ))
            .exhaustive(),
        )}
      </Process.Steps>
    </Process.Root>
  );
}
