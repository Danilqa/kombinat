import { match } from 'ts-pattern';

import { checkIsSameRun } from '../run/run-key';
import type { RunKey } from '../run/types';
import { listFlowStages } from './flows';
import type { RoutineName } from './ids';
import type { Flow, FlowRoutine, FlowRun, FlowRunStage } from './types';

export function findFlow<T extends FlowRoutine>(
  flows: Flow<T>[],
  start: RoutineName,
): Flow<T> | undefined {
  return flows.find(flow => flow.start === start);
}

export function findFlowOfRoutine<T extends FlowRoutine>(
  flows: Flow<T>[],
  routine: RoutineName,
): Flow<T> | undefined {
  return flows.find(flow => flow.steps.flat().some(({ name }) => name === routine));
}

export function findFlowRun(flowRuns: FlowRun[], id: RunKey): FlowRun | undefined {
  return flowRuns.find(flowRun => checkIsSameRun(flowRun.id, id));
}

export function findFlowRunOfRun(flowRuns: FlowRun[], run: RunKey): FlowRun | undefined {
  return flowRuns.find(flowRun => flowRun.runs.some(linked => checkIsSameRun(linked, run)));
}

export function listFlowRunStages<T extends FlowRoutine>(
  flow: Flow<T>,
  flowRun: FlowRun,
): FlowRunStage<T>[] {
  return listFlowStages(flow).map(stage =>
    match(stage)
      .with({ kind: 'routines' }, ({ routines }): FlowRunStage<T> => ({
        kind: 'routines',
        routines: routines.map(routine => ({
          routine,
          runs: flowRun.runs.filter(run => run.routine === routine.name),
        })),
      }))
      .with({ kind: 'approval' }, ({ routines }): FlowRunStage<T> => ({
        kind: 'approval',
        routines,
        approvals: flowRun.approvals.filter(approval =>
          routines.some(({ name }) => name === approval.nextRoutine),
        ),
      }))
      .exhaustive(),
  );
}
