import type { FlowRun } from 'domains/routine/types';
import { getRunSummary } from 'domains/run/outcome';
import { checkIsRunActive } from 'domains/run/status';

export function getFlowRunTitle({ start }: Pick<FlowRun, 'start'>): string {
  return (
    getRunSummary(start) ||
    `${start.routine} ${checkIsRunActive(start) ? 'is running' : 'has not reported yet'}`
  );
}
