import { match } from 'ts-pattern';
import { Process } from 'design-system';
import { getFlowTrigger } from 'domains/routine/flow-labels';
import type { RoutineSummary } from 'domains/routine/types';
import { getWebhookOrPollLabel } from 'domains/routine/utils';
import type { RunTrigger } from 'domains/run/types';
import { RunNowButton } from '../run-now-button';
import { getTriggerIcon } from './trigger-icon';

function getTriggerTitle(routine: RoutineSummary, trigger: RunTrigger): string {
  return match(trigger)
    .with('schedule', 'manual', () => routine.scheduleHuman)
    .otherwise(() => getWebhookOrPollLabel(routine));
}

interface FlowTriggerProps {
  routine: RoutineSummary;
}

export function FlowTrigger({ routine }: FlowTriggerProps) {
  const trigger = getFlowTrigger(routine);
  return (
    <Process.Trigger
      icon={getTriggerIcon(trigger)}
      title={getTriggerTitle(routine, trigger)}
      description={`Starts ${routine.name}`}
      action={
        <RunNowButton
          routine={routine.name}
          runs={routine.runs}
          isRunning={routine.running}
          variant="secondary"
        />
      }
    />
  );
}
