import { isMatching } from 'ts-pattern';
import { findFlowOfRoutine } from 'domains/routine/flow-run-stages';
import { listFlows } from 'domains/routine/flows';
import { formatRunKey, toRunKey } from 'domains/run/run-key';
import type { RunKey, RunRecord } from 'domains/run/types';
import type { RunDetailLink } from '@web-app/domains/run/components';
import { getFlowRunPath, getRunPath } from '@web-app/paths';
import { useRoutines } from '../queries';

function getFlowRunKey(run: RunRecord): RunKey | null {
  if (run.flowRun !== null) return run.flowRun;
  const isFirstRun = run.startedAfter === null && !isMatching({ trigger: 'chain' }, run);
  return isFirstRun ? toRunKey(run) : null;
}

export function useRunFlowLinks(run: RunRecord | undefined): RunDetailLink[] {
  const { data: routines } = useRoutines();
  if (run === undefined || routines === undefined) return [];
  const flow = findFlowOfRoutine(listFlows(routines), run.routine);
  const flowRun = getFlowRunKey(run);
  const { startedAfter } = run;
  return [
    ...(flow === undefined || flowRun === null
      ? []
      : [
          {
            label: 'Flow run',
            text: formatRunKey(flowRun),
            to: getFlowRunPath(flow.start, flowRun),
          },
        ]),
    ...(startedAfter === null
      ? []
      : [
          {
            label: 'Started after',
            text: formatRunKey(startedAfter),
            to: getRunPath(startedAfter.routine, startedAfter.id),
          },
        ]),
  ];
}
