import { match } from 'ts-pattern';
import { Process } from 'design-system';
import { listFlowRunStages } from 'domains/routine/flow-run-stages';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import { ApprovalRunStep } from './approval-run-step';
import { FlowRunTrigger } from './flow-run-trigger';
import { RoutinesRunStep } from './routines-run-step';

interface FlowRunProcessProps {
  flow: Flow<RoutineSummary>;
  flowRun: FlowRun;
}

export function FlowRunProcess({ flow, flowRun }: FlowRunProcessProps) {
  return (
    <Process.Root>
      <Process.Label>Trigger</Process.Label>
      <FlowRunTrigger start={flowRun.start} />
      <Process.Connector variant="dotted" label={<Process.Label>Steps</Process.Label>} />
      <Process.Steps aria-label="Steps of this flow run">
        {listFlowRunStages(flow, flowRun).map((stage, index) =>
          match(stage)
            .with({ kind: 'approval' }, ({ routines, approvals }) => (
              <ApprovalRunStep
                key={`approval-${index}`}
                number={index + 1}
                isBeforeStart={index < flowRun.startStage}
                routines={routines}
                approvals={approvals}
              />
            ))
            .with({ kind: 'routines' }, ({ routines }) => (
              <RoutinesRunStep
                key={`routines-${index}`}
                number={index + 1}
                startRoutine={flowRun.id.routine}
                isBeforeStart={index < flowRun.startStage}
                routines={routines}
              />
            ))
            .exhaustive(),
        )}
      </Process.Steps>
    </Process.Root>
  );
}
