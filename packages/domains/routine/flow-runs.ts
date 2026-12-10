import { isMatching, match } from 'ts-pattern';

import type { Approval } from '../approval/types';
import { checkIsSameRun, toFlowRunKey, toRunKey } from '../run/run-key';
import { compareRunsByNewest } from '../run/runs-page';
import { checkIsRunActive } from '../run/status';
import type { RunKey, RunRecord } from '../run/types';
import { findRunNeedingUser, findStateApproval, getFlowRunState } from './flow-run-state';
import type { FlowRunLinks } from './flow-run-state';
import { listFlowStages } from './flows';
import type { RoutineName } from './ids';
import type { Flow, FlowRoutine, FlowRun, FlowRunState } from './types';

function toTime(iso: string): number {
  return Date.parse(iso);
}

function checkIsUnlinkedChainRun(run: RunRecord): boolean {
  return isMatching({ trigger: 'chain', startedAfter: null }, run);
}

function findTimedChainedRun(
  before: RunRecord,
  routine: RoutineName,
  runs: RunRecord[],
): RunRecord | undefined {
  if (before.endedAt === null) return undefined;
  const endedAt = toTime(before.endedAt);
  const nextEndedAt = Math.min(
    ...runs.flatMap(run =>
      run.routine === before.routine && run.endedAt !== null && toTime(run.endedAt) > endedAt
        ? [toTime(run.endedAt)]
        : [],
    ),
  );
  return runs
    .filter(
      run =>
        run.routine === routine &&
        checkIsUnlinkedChainRun(run) &&
        toTime(run.startedAt) >= endedAt &&
        toTime(run.startedAt) < nextEndedAt,
    )
    .toSorted((a, b) => toTime(a.startedAt) - toTime(b.startedAt))[0];
}

function listNextRuns(
  before: RunRecord,
  next: FlowRoutine,
  approval: Approval | undefined,
  runs: RunRecord[],
): RunRecord[] {
  const linked = runs.filter(
    run =>
      run.routine === next.name &&
      run.startedAfter !== null &&
      checkIsSameRun(run.startedAfter, before),
  );
  if (linked.length > 0)
    return linked.toSorted((a, b) => toTime(a.startedAt) - toTime(b.startedAt));
  const unlinked = next.approval
    ? runs.find(
        run =>
          run.routine === next.name &&
          run.id === approval?.startedRunId &&
          checkIsUnlinkedChainRun(run),
      )
    : findTimedChainedRun(before, next.name, runs);
  return unlinked === undefined ? [] : [unlinked];
}

interface FlowRunStart {
  id: RunKey;
  start: RunRecord;
  cutRuns: RunRecord[];
}

function listFlowRunStarts(runs: RunRecord[]): FlowRunStart[] {
  const firstRuns = runs.filter(
    run => run.startedAfter === null && !isMatching({ trigger: 'chain' }, run),
  );
  const cutRuns = runs
    .filter(run => {
      const before = run.startedAfter;
      return before !== null && !runs.some(other => checkIsSameRun(other, before));
    })
    .toSorted((a, b) => toTime(a.startedAt) - toTime(b.startedAt));
  const listCutRuns = (id: RunKey) => cutRuns.filter(run => checkIsSameRun(toFlowRunKey(run), id));
  const standIns = cutRuns.filter(run => {
    const id = toFlowRunKey(run);
    return !firstRuns.some(first => checkIsSameRun(first, id)) && listCutRuns(id)[0] === run;
  });
  return [
    ...firstRuns.map(start => ({ id: toRunKey(start), start })),
    ...standIns.map(start => ({ id: toFlowRunKey(start), start })),
  ]
    .map(({ id, start }) => ({
      id,
      start,
      cutRuns: listCutRuns(id).filter(run => run !== start),
    }))
    .toSorted((a, b) => compareRunsByNewest(a.start, b.start));
}

function collectFlowRunLinks(
  { start, cutRuns }: FlowRunStart,
  routines: FlowRoutine[],
  runs: RunRecord[],
  approvals: Approval[],
): FlowRunLinks {
  const linkedRuns = [start, ...cutRuns];
  const linkedApprovals: Approval[] = [];
  for (const before of linkedRuns) {
    for (const next of routines.filter(({ startsAfter }) => startsAfter === before.routine)) {
      const approval = approvals.find(
        candidate =>
          candidate.nextRoutine === next.name && checkIsSameRun(candidate.reviewedRun, before),
      );
      if (approval !== undefined) linkedApprovals.push(approval);
      linkedRuns.push(...listNextRuns(before, next, approval, runs));
    }
  }
  return { runs: linkedRuns, approvals: linkedApprovals };
}

export function listFlowRuns<T extends FlowRoutine>(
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
  const flowRuns = listFlowRunStarts(runs.filter(run => routineStages.has(run.routine))).map(
    (flowRunStart): FlowRun => {
      const { id, start } = flowRunStart;
      const links = collectFlowRunLinks(flowRunStart, routines, runs, approvals);
      const state = getFlowRunState(links);
      const approval = findStateApproval(state, links);
      const furthest = links.runs.toSorted(
        (a, b) => getRunStage(b) - getRunStage(a) || toTime(b.startedAt) - toTime(a.startedAt),
      )[0];
      const shownRun =
        (approval === null
          ? match(state)
              .with('needs_you', () => findRunNeedingUser(links))
              .with('working', () => links.runs.find(checkIsRunActive))
              .with('declined', 'done', () => furthest)
              .exhaustive()
          : links.runs.find(run => checkIsSameRun(approval.reviewedRun, run))) ?? start;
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
  return flowRuns.filter(
    flowRun =>
      flowRun.start.routine === flow.start ||
      flowRun.start.startedAfter !== null ||
      flowRun.runs.length > 1 ||
      !isMatching({ state: 'done' }, flowRun),
  );
}

export function getFlowRunStateLabel(state: FlowRunState): string {
  return match(state)
    .with('needs_you', () => 'Needs you')
    .with('working', () => 'Working')
    .with('declined', () => 'Declined')
    .with('done', () => 'Done')
    .exhaustive();
}
