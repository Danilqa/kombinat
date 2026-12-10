import { Process, RelativeTime } from 'design-system';
import { getTriggerLabel } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { getTriggerIcon } from '../flow-process';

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
