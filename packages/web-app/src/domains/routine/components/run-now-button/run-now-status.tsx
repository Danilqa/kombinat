import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';

interface RunNowStatusProps {
  routine: RoutineName;
  runs: number;
  isStarted: boolean;
  startedRuns: number | undefined;
  scheduledTime: string | null;
}

export function RunNowStatus({
  routine,
  runs,
  isStarted,
  startedRuns,
  scheduledTime,
}: RunNowStatusProps) {
  const startedCount = startedRuns ?? runs;
  return (
    <Text role="status" className="sr-only">
      {isStarted &&
        (startedCount === 1
          ? `Started a run of ${routine}`
          : `Started ${startedCount} runs of ${routine}`)}
      {scheduledTime !== null && `${routine} runs once at ${scheduledTime}`}
    </Text>
  );
}
