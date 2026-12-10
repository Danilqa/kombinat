import { CalendarClock, Hand, Webhook } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { match } from 'ts-pattern';

import { Process } from 'design-system';
import type { RoutineSummary } from 'domains/routine/types';
import { RunNowButton } from '../run-now-button';
import { getFlowTriggerKind } from './flow-labels';

interface FlowTriggerProps {
  routine: RoutineSummary;
}

function getTriggerIcon(routine: RoutineSummary): LucideIcon {
  return match(getFlowTriggerKind(routine))
    .with('schedule', () => CalendarClock)
    .with('webhook', () => Webhook)
    .with('manual', () => Hand)
    .exhaustive();
}

function getTriggerTitle(routine: RoutineSummary): string {
  return match(getFlowTriggerKind(routine))
    .with('schedule', () => routine.scheduleHuman)
    .with('webhook', () => 'Webhook')
    .with('manual', () => 'Run by hand')
    .exhaustive();
}

export function FlowTrigger({ routine }: FlowTriggerProps) {
  return (
    <Process.Trigger
      icon={getTriggerIcon(routine)}
      title={getTriggerTitle(routine)}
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
