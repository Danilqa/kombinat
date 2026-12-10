import type { Approval } from 'domains/approval/types';
import { listFlowRuns } from 'domains/routine/flow-runs';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import type { PollingOptions } from '@web-app/polling';
import { useRoutinesRuns } from '../queries';

interface FlowRunsQuery {
  flowRuns: FlowRun[];
  error: Error | null;
  isPending: boolean;
}

export function useFlowRuns(
  flow: Flow<RoutineSummary>,
  approvals: Approval[],
  options: PollingOptions = {},
): FlowRunsQuery {
  const { runs, error, isPending } = useRoutinesRuns(
    flow.steps.flat().map(({ name }) => name),
    options,
  );
  return { flowRuns: listFlowRuns(flow, runs, approvals), error, isPending };
}
