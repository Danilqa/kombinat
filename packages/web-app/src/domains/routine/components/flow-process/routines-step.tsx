import { Link } from 'react-router';
import { Badge, Process, RelativeTime } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { getRoutinePath } from '@web-app/paths';
import { getRoutineNote } from './flow-labels';

interface RoutineAsideProps {
  routine: RoutineSummary;
}

function RoutineAside({ routine: { enabled, lastRun } }: RoutineAsideProps) {
  return (
    <>
      {!enabled && <Badge variant="ghost">Off</Badge>}
      {lastRun === null ? (
        <Text variant="body-sm" tone="muted">
          No runs yet
        </Text>
      ) : (
        <>
          <RunStatusBadge run={lastRun} />
          <Text variant="body-sm" tone="muted">
            <RelativeTime iso={lastRun.endedAt ?? lastRun.startedAt} />
          </Text>
        </>
      )}
    </>
  );
}

interface RoutinesStepProps {
  number: number;
  routines: RoutineSummary[];
}

export function RoutinesStep({ number, routines }: RoutinesStepProps) {
  return (
    <Process.Step>
      {routines.map((routine, index) => (
        <Process.StepRow
          key={routine.name}
          asChild
          number={index === 0 ? number : undefined}
          title={routine.name}
          description={getRoutineNote(routine)}
          aside={<RoutineAside routine={routine} />}
        >
          <Link to={getRoutinePath(routine.name)} />
        </Process.StepRow>
      ))}
    </Process.Step>
  );
}
