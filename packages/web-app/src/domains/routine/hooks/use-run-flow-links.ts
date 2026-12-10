import { findFlowOfRoutine, listFlows } from 'domains/routine/flows';
import { findFlowRunKeyOfRun, formatRunKey } from 'domains/run/run-key';
import type { RunRecord } from 'domains/run/types';
import type { RunDetailLink } from '@web-app/domains/run/components';
import { getFlowRunPath, getRunPath } from '@web-app/paths';
import { useRoutines } from '../queries';

export function useRunFlowLinks(run: RunRecord | undefined): RunDetailLink[] {
  const { data: routines } = useRoutines();
  if (run === undefined || routines === undefined) return [];
  const flow = findFlowOfRoutine(listFlows(routines), run.routine);
  const flowRun = findFlowRunKeyOfRun(run);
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
