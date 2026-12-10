import { Link } from 'react-router';
import { Badge, Process } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { FlowRunRoutine, RoutineSummary } from 'domains/routine/types';
import { getRunSummary } from 'domains/run/outcome';
import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { RunDuration, RunStatusBadge } from '@web-app/domains/run/components';
import { getRunPath } from '@web-app/paths';

interface StepRunRow {
  routine: RoutineSummary;
  run: RunRecord | null;
}

function listStepRunRows(routines: FlowRunRoutine<RoutineSummary>[]): StepRunRow[] {
  return routines.flatMap(({ routine, runs }): StepRunRow[] =>
    runs.length === 0
      ? [{ routine, run: null }]
      : runs.map((run): StepRunRow => ({ routine, run })),
  );
}

function getRunNote(run: RunRecord): string {
  if (checkIsRunActive(run)) return `${run.routine} is running`;
  return getRunSummary(run) || 'No result';
}

function getMissingRunNote(
  routine: RoutineName,
  startRoutine: RoutineName,
  isBeforeStart: boolean,
): string {
  if (routine === startRoutine) return 'Its run was deleted';
  return isBeforeStart ? 'Not part of this flow run' : 'Not reached';
}

interface RoutinesRunStepProps {
  number: number;
  startRoutine: RoutineName;
  isBeforeStart: boolean;
  routines: FlowRunRoutine<RoutineSummary>[];
}

export function RoutinesRunStep({
  number,
  startRoutine,
  isBeforeStart,
  routines,
}: RoutinesRunStepProps) {
  return (
    <Process.Step>
      {listStepRunRows(routines).map(({ routine, run }, index) =>
        run === null ? (
          <Process.StepRow
            key={routine.name}
            isDimmed
            number={index === 0 ? number : undefined}
            title={routine.name}
            description={getMissingRunNote(routine.name, startRoutine, isBeforeStart)}
            aside={!routine.enabled && <Badge variant="ghost">Off</Badge>}
          />
        ) : (
          <Process.StepRow
            key={`${run.routine}/${run.id}`}
            asChild
            number={index === 0 ? number : undefined}
            title={routine.name}
            description={getRunNote(run)}
            aside={
              <>
                <RunStatusBadge run={run} />
                <Text variant="body-sm" tone="muted" isNumeric>
                  <RunDuration run={run} />
                </Text>
              </>
            }
          >
            <Link to={getRunPath(run.routine, run.id)} />
          </Process.StepRow>
        ),
      )}
    </Process.Step>
  );
}
