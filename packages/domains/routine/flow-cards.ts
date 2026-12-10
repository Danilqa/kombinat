import { isMatching, match } from 'ts-pattern';

import { getApprovalState } from '../approval/labels';
import type { ApprovalState } from '../approval/labels';
import { checkIsWaiting } from '../approval/records';
import type { Approval } from '../approval/types';
import { compareRunsByNewest } from '../run/runs-page';
import { checkIsRunActive } from '../run/status';
import type { RunRecord } from '../run/types';
import { listFlowStages } from './flows';
import type { RoutineName } from './ids';
import type { Flow, FlowCard, FlowCardState, FlowRoutine } from './types';

function toTime(iso: string): number {
  return Date.parse(iso);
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
        isMatching({ trigger: 'chain' }, run) &&
        toTime(run.startedAt) >= endedAt &&
        toTime(run.startedAt) < nextEndedAt,
    )
    .toSorted((a, b) => toTime(a.startedAt) - toTime(b.startedAt))[0];
}

function checkIsReviewOf(approval: Approval, run: RunRecord): boolean {
  return approval.reviewedRun.routine === run.routine && approval.reviewedRun.id === run.id;
}

function checkNeedsUser(run: RunRecord): boolean {
  const hasSucceeded = isMatching({ status: 'succeeded' }, run);
  return !checkIsRunActive(run) && (!hasSucceeded || run.blockedActions.length > 0);
}

interface CardLinks {
  runs: RunRecord[];
  approvals: Approval[];
}

function collectCardLinks(
  start: RunRecord,
  routines: FlowRoutine[],
  runs: RunRecord[],
  approvals: Approval[],
): CardLinks {
  const cardRuns = [start];
  const cardApprovals: Approval[] = [];
  for (const before of cardRuns) {
    for (const next of routines.filter(({ startsAfter }) => startsAfter === before.routine)) {
      const approval = approvals.find(
        candidate => candidate.nextRoutine === next.name && checkIsReviewOf(candidate, before),
      );
      if (approval !== undefined) cardApprovals.push(approval);
      const run = next.approval
        ? runs.find(
            candidate => candidate.routine === next.name && candidate.id === approval?.startedRunId,
          )
        : findTimedChainedRun(before, next.name, runs);
      if (run !== undefined) cardRuns.push(run);
    }
  }
  return { runs: cardRuns, approvals: cardApprovals };
}

function findApprovalInState(approvals: Approval[], state: ApprovalState): Approval | undefined {
  return approvals.find(approval => getApprovalState(approval) === state);
}

function findRunNeedingUser({ runs, approvals }: CardLinks): RunRecord | undefined {
  return runs.find(
    run =>
      checkNeedsUser(run) &&
      !approvals.some(approval => checkIsReviewOf(approval, run) && !checkIsWaiting(approval)),
  );
}

function getFlowCardState(links: CardLinks): FlowCardState {
  const { runs, approvals } = links;
  if (
    findRunNeedingUser(links) !== undefined ||
    findApprovalInState(approvals, 'waiting') !== undefined
  ) {
    return 'needs_you';
  }
  if (runs.some(checkIsRunActive) || findApprovalInState(approvals, 'starting') !== undefined) {
    return 'working';
  }
  return findApprovalInState(approvals, 'declined') === undefined ? 'done' : 'declined';
}

export function listFlowCards<T extends FlowRoutine>(
  flow: Flow<T>,
  runs: RunRecord[],
  approvals: Approval[],
): FlowCard[] {
  const stages = listFlowStages(flow);
  const routineStages = new Map<RoutineName, number>();
  const approvalStages = new Map<RoutineName, number>();
  for (const [index, stage] of stages.entries()) {
    const stageMap = isMatching({ kind: 'approval' }, stage) ? approvalStages : routineStages;
    for (const { name } of stage.routines) stageMap.set(name, index);
  }
  const getRunStage = (run: RunRecord) => routineStages.get(run.routine) ?? 0;
  const routines = flow.steps.flat();
  const cards = runs
    .filter(run => routineStages.has(run.routine) && !isMatching({ trigger: 'chain' }, run))
    .toSorted(compareRunsByNewest)
    .map((start): FlowCard => {
      const links = collectCardLinks(start, routines, runs, approvals);
      const state = getFlowCardState(links);
      const approval =
        match(state)
          .with('needs_you', () => findApprovalInState(links.approvals, 'waiting'))
          .with('working', () =>
            links.runs.some(checkIsRunActive)
              ? undefined
              : findApprovalInState(links.approvals, 'starting'),
          )
          .with('declined', () => findApprovalInState(links.approvals, 'declined'))
          .with('done', () => undefined)
          .exhaustive() ?? null;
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
          : links.runs.find(run => checkIsReviewOf(approval, run))) ?? start;
      return {
        start,
        runs: links.runs,
        run: shownRun,
        approval,
        startStage: getRunStage(start),
        stage:
          approval === null
            ? getRunStage(shownRun)
            : (approvalStages.get(approval.nextRoutine) ?? getRunStage(shownRun)),
        state,
      };
    });
  return cards.filter(
    card =>
      card.start.routine === flow.start ||
      card.runs.length > 1 ||
      !isMatching({ state: 'done' }, card),
  );
}

export function getFlowCardStateLabel(state: FlowCardState): string {
  return match(state)
    .with('needs_you', () => 'Needs you')
    .with('working', () => 'Working')
    .with('declined', () => 'Declined')
    .with('done', () => 'Done')
    .exhaustive();
}
