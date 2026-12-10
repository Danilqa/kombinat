import { isMatching } from 'ts-pattern';

import type { Approval } from '../approval/types';
import { checkIsFirstRun, checkIsSameRun, toFlowRunKey, toRunKey } from '../run/run-key';
import { compareRunsByNewest } from '../run/runs-page';
import type { RunKey, RunRecord } from '../run/types';
import type { FlowRunLinks } from './flow-run-state';
import type { RoutineName } from './ids';
import type { FlowRoutine } from './types';

function toTime(iso: string): number {
  return Date.parse(iso);
}

export function compareRunsByStart(a: RunRecord, b: RunRecord): number {
  return toTime(a.startedAt) - toTime(b.startedAt);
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
    .toSorted(compareRunsByStart)[0];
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
  if (linked.length > 0) return linked.toSorted(compareRunsByStart);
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

export interface FlowRunStart {
  id: RunKey;
  start: RunRecord;
  cutRuns: RunRecord[];
}

export function listFlowRunStarts(runs: RunRecord[]): FlowRunStart[] {
  const firstRuns = runs.filter(checkIsFirstRun);
  const cutRuns = runs
    .filter(run => {
      const before = run.startedAfter;
      return before !== null && !runs.some(other => checkIsSameRun(other, before));
    })
    .toSorted(compareRunsByStart);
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

function checkIsStartedBy(approval: Approval, run: RunRecord): boolean {
  return run.routine === approval.nextRoutine && run.id === approval.startedRunId;
}

export function collectFlowRunLinks(
  { id, start, cutRuns }: FlowRunStart,
  routines: FlowRoutine[],
  runs: RunRecord[],
  approvals: Approval[],
): FlowRunLinks {
  const linkedRuns = [start, ...cutRuns];
  for (const before of linkedRuns) {
    for (const next of routines.filter(({ startsAfter }) => startsAfter === before.routine)) {
      const approval = approvals.find(
        candidate =>
          candidate.nextRoutine === next.name && checkIsSameRun(candidate.reviewedRun, before),
      );
      linkedRuns.push(...listNextRuns(before, next, approval, runs));
    }
  }
  const linkedApprovals = approvals.filter(
    approval =>
      checkIsSameRun(approval.reviewedRun, id) ||
      linkedRuns.some(
        run => checkIsSameRun(approval.reviewedRun, run) || checkIsStartedBy(approval, run),
      ),
  );
  return { runs: linkedRuns, approvals: linkedApprovals };
}
