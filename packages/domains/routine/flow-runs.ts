import { isMatching } from 'ts-pattern';

import { checkNeedsDecision } from '../approval/labels';
import type { Approval } from '../approval/types';
import { checkIsSameRun } from '../run/run-key';
import type { RunKey, RunRecord } from '../run/types';
import { collectFlowRunLinks, compareRunsByStart, listFlowRunStarts } from './flow-run-links';
import { findFlowRunFocus, getFlowRunState } from './flow-run-state';
import { listFlowStages } from './flows';
import type { RoutineName } from './ids';
import type { Flow, FlowRoutine, FlowRun } from './types';

export function listAllFlowRuns<T extends FlowRoutine>(
  flow: Flow<T>,
  runs: RunRecord[],
  approvals: Approval[],
): FlowRun[] {
  const routineStages = new Map<RoutineName, number>();
  const approvalStages = new Map<RoutineName, number>();
  for (const [index, stage] of listFlowStages(flow).entries()) {
    const stageMap = isMatching({ kind: 'approval' }, stage) ? approvalStages : routineStages;
    for (const { name } of stage.routines) stageMap.set(name, index);
  }
  const getRunStage = (run: RunRecord) => routineStages.get(run.routine) ?? 0;
  const routines = flow.steps.flat();
  return listFlowRunStarts(runs.filter(run => routineStages.has(run.routine))).map(
    (flowRunStart): FlowRun => {
      const { id, start } = flowRunStart;
      const links = collectFlowRunLinks(flowRunStart, routines, runs, approvals);
      const state = getFlowRunState(links);
      const furthest = links.runs.toSorted(
        (a, b) => getRunStage(b) - getRunStage(a) || compareRunsByStart(b, a),
      )[0];
      const focus = findFlowRunFocus(state, links, furthest);
      const { approval } = focus;
      const shownRun = focus.run ?? start;
      return {
        id,
        start,
        runs: links.runs,
        approvals: links.approvals,
        run: shownRun,
        approval,
        startStage: getRunStage(start),
        stage:
          approval === null
            ? getRunStage(shownRun)
            : (approvalStages.get(approval.nextRoutine) ?? getRunStage(shownRun)),
        state,
      };
    },
  );
}

export function listFlowRuns<T extends FlowRoutine>(
  flow: Flow<T>,
  runs: RunRecord[],
  approvals: Approval[],
): FlowRun[] {
  return listAllFlowRuns(flow, runs, approvals).filter(
    flowRun =>
      flowRun.start.routine === flow.start ||
      flowRun.start.startedAfter !== null ||
      flowRun.runs.length > 1 ||
      !isMatching({ state: 'done' }, flowRun),
  );
}

export function findFlowRun(flowRuns: FlowRun[], id: RunKey): FlowRun | undefined {
  return flowRuns.find(flowRun => checkIsSameRun(flowRun.id, id));
}

function checkWaitsForDecision(flowRun: FlowRun): boolean {
  return flowRun.approvals.some(checkNeedsDecision);
}

export function orderFlowRunsByDecision(flowRuns: FlowRun[]): FlowRun[] {
  return flowRuns.toSorted(
    (a, b) => Number(checkWaitsForDecision(b)) - Number(checkWaitsForDecision(a)),
  );
}
