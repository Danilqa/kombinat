import type { Approval } from '../approval/types';
import { listChainLoops } from './chain';
import type { RoutineName } from './ids';
import type { ChainedRoutine, Flow, FlowRoutine, FlowStage } from './types';

export function listFlows<T extends ChainedRoutine>(routines: T[]): Flow<T>[] {
  const looped = new Set(listChainLoops(routines).flat());
  const names = new Set(routines.map(routine => routine.name));
  const listNext = (name: RoutineName) =>
    routines.filter(routine => routine.startsAfter === name && !looped.has(routine.name));
  return routines.flatMap(routine => {
    const isStart =
      !looped.has(routine.name) &&
      (routine.startsAfter === null || !names.has(routine.startsAfter));
    if (!isStart) return [];
    const steps: T[][] = [];
    for (let step = [routine]; step.length > 0; step = step.flatMap(({ name }) => listNext(name))) {
      steps.push(step);
    }
    return steps.length > 1 ? [{ start: routine.name, steps }] : [];
  });
}

export function findFlow<T extends ChainedRoutine>(
  flows: Flow<T>[],
  start: RoutineName,
): Flow<T> | undefined {
  return flows.find(flow => flow.start === start);
}

export function findFlowOfRoutine<T extends ChainedRoutine>(
  flows: Flow<T>[],
  routine: RoutineName,
): Flow<T> | undefined {
  return flows.find(flow => flow.steps.flat().some(({ name }) => name === routine));
}

export function listFlowStages<T extends FlowRoutine>(flow: Flow<T>): FlowStage<T>[] {
  return flow.steps.flatMap((routines, index): FlowStage<T>[] => {
    const gated = index === 0 ? [] : routines.filter(routine => routine.approval);
    const stage: FlowStage<T> = { kind: 'routines', routines };
    return gated.length === 0 ? [stage] : [{ kind: 'approval', routines: gated }, stage];
  });
}

export function listFlowApprovals<T extends FlowRoutine>(
  flow: Flow<T>,
  approvals: Approval[],
): Approval[] {
  const routines = flow.steps.flat();
  return approvals.filter(approval =>
    routines.some(
      routine =>
        routine.approval &&
        routine.name === approval.nextRoutine &&
        routine.startsAfter === approval.reviewedRun.routine,
    ),
  );
}
