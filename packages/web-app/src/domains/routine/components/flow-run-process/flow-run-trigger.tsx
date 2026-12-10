import { CalendarClock, Hand, Link2, RefreshCw, Webhook } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { match } from 'ts-pattern';
import { Process, RelativeTime } from 'design-system';
import { getTriggerLabel } from 'domains/run/status';
import type { RunRecord, RunTrigger } from 'domains/run/types';

function getTriggerIcon(trigger: RunTrigger): LucideIcon {
  return match(trigger)
    .with('schedule', 'catch_up', () => CalendarClock)
    .with('webhook', () => Webhook)
    .with('poll', () => RefreshCw)
    .with('manual', () => Hand)
    .with('chain', () => Link2)
    .exhaustive();
}

interface FlowRunTriggerProps {
  start: RunRecord;
}

export function FlowRunTrigger({ start }: FlowRunTriggerProps) {
  return (
    <Process.Trigger
      icon={getTriggerIcon(start.trigger)}
      title={getTriggerLabel(start.trigger)}
      description={
        <>
          Started {start.routine} <RelativeTime iso={start.startedAt} />
        </>
      }
    />
  );
}
