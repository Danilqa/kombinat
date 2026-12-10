import type { Approval } from 'domains/approval/types';
import { listAllFlowRuns, listFlowRuns } from 'domains/routine/flow-runs';
import { listFlowApprovals } from 'domains/routine/flows';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import { formatRunKey } from 'domains/run/run-key';
import type { RunRecord } from 'domains/run/types';
import type { PollingOptions } from '@web-app/polling';
import { useRoutinesRuns } from '../queries';

interface FlowRunsOptions extends PollingOptions {
  extraRuns?: RunRecord[];
}

interface FlowRunsQuery {
  flowRuns: FlowRun[];
  allFlowRuns: FlowRun[];
  hasLoadedRuns: boolean;
  error: Error | null;
  isPending: boolean;
}

function toUniqueRuns(runs: RunRecord[]): RunRecord[] {
  return [...new Map(runs.map(run => [formatRunKey(run), run])).values()];
}

export function useFlowRuns(
  flow: Flow<RoutineSummary>,
  approvals: Approval[],
  { extraRuns = [], ...options }: FlowRunsOptions = {},
): FlowRunsQuery {
  const { runs, error, isPending } = useRoutinesRuns(
    flow.steps.flat().map(({ name }) => name),
    options,
  );
  const reviewedRuns = listFlowApprovals(flow, approvals).flatMap(({ run }) => run ?? []);
  const allRuns = toUniqueRuns([...reviewedRuns, ...extraRuns, ...runs]);
  return {
    flowRuns: listFlowRuns(flow, allRuns, approvals),
    allFlowRuns: listAllFlowRuns(flow, allRuns, approvals),
    hasLoadedRuns: runs.length > 0,
    error,
    isPending,
  };
}
