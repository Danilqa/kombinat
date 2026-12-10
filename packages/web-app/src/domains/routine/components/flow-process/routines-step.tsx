import { Link } from 'react-router';
import { Badge, Process } from 'design-system';
import { getRoutineNote } from 'domains/routine/flow-labels';
import type { RoutineSummary } from 'domains/routine/types';
import { getRoutinePath } from '@web-app/paths';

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
          aside={!routine.enabled && <Badge variant="ghost">Off</Badge>}
        >
          <Link to={getRoutinePath(routine.name)} />
        </Process.StepRow>
      ))}
    </Process.Step>
  );
}
