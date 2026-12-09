import { Play } from 'lucide-react';
import { Command, Icon, InlineError } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import { useStartRoutineRun } from '../queries';

interface RunNowCommandItemProps {
  routine: RoutineSummary;
  value: string;
  onStarted: () => void;
}

export function RunNowCommandItem({ routine, value, onStarted }: RunNowCommandItemProps) {
  const startRun = useStartRoutineRun(routine.name, onStarted);
  return (
    <Command.Item
      value={value}
      disabled={startRun.isPending || routine.running}
      onSelect={() => startRun.mutate(undefined)}
    >
      <Icon icon={Play} isFilled isPending={startRun.isPending} />
      <Text tone="fg" className="min-w-0 flex-1 truncate">
        Run <Text weight="medium">{routine.name}</Text> now
      </Text>
      {startRun.error && <InlineError message={startRun.error.message} />}
      {routine.running && (
        <Text variant="body-sm" tone="muted">
          Running
        </Text>
      )}
    </Command.Item>
  );
}
