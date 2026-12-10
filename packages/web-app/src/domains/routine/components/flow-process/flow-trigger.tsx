import { CalendarClock, Hand, Webhook } from 'lucide-react';
import { match } from 'ts-pattern';
import { Process } from 'design-system';
import type { RoutineSummary } from 'domains/routine/types';
import { getFlowTriggerKind } from './flow-labels';

interface FlowTriggerProps {
  routine: RoutineSummary;
}

export function FlowTrigger({ routine }: FlowTriggerProps) {
  const description = `Starts ${routine.name}`;
  return match(getFlowTriggerKind(routine))
    .with('schedule', () => (
      <Process.Trigger
        icon={CalendarClock}
        title={routine.scheduleHuman}
        description={description}
      />
    ))
    .with('webhook', () => (
      <Process.Trigger icon={Webhook} title="Webhook" description={description} />
    ))
    .with('manual', () => (
      <Process.Trigger icon={Hand} title="Run by hand" description={description} />
    ))
    .exhaustive();
}
