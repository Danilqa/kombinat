import { Play } from 'lucide-react';
import { Command, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import { useTransitionMutation } from '@web-app/hooks';
import { useStartRoutineRun } from '../../queries';

interface RunNowCommandItemProps {
  routine: RoutineSummary;
  value: string;
  onStarted: () => void;
  onStartError: (error: Error | null) => void;
}

export function RunNowCommandItem({
  routine,
  value,
  onStarted,
  onStartError,
}: RunNowCommandItemProps) {
  const startRun = useTransitionMutation(useStartRoutineRun(routine.name, onStarted));

  function start() {
    onStartError(null);
    startRun.mutate(undefined, { onError: onStartError });
  }

  return (
    <Command.Item value={value} disabled={startRun.isPending || routine.running} onSelect={start}>
      <Icon size="md" icon={Play} isFilled isPending={startRun.isPending} />
      <Text tone="fg" className="min-w-0 flex-1 truncate">
        Run <Text weight="medium">{routine.name}</Text> now
      </Text>
      {routine.running && (
        <Text variant="body-sm" tone="muted">
          Running
        </Text>
      )}
    </Command.Item>
  );
}
