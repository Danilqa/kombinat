import { match } from 'ts-pattern';

import { listFlowStages } from './flows';
import type { Flow, FlowRoutine, FlowRun, FlowRunStage } from './types';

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
