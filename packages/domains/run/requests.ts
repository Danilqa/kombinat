import { requestRoute, type Api } from 'utils/api';

import type { RoutineName } from '../routine/ids';
import type { MessageTiming, Transcript } from '../transcript/types';
import type { RunId } from './ids';
import { RUN_ROUTES } from './routes';
import { formatRunKey } from './run-key';
import type {
  RunKey,
  RunRecord,
  RunsCursor,
  RunsPage,
  RunStatus,
  RunWithTranscript,
  UsageLimitWaitAction,
} from './types';

export async function getRunsPage(
  api: Api,
  routine: RoutineName | null,
  cursor: RunsCursor | null,
  status: RunStatus | null = null,
): Promise<RunsPage> {
  const route = RUN_ROUTES.getRunsPage;
  return requestRoute(
    api,
    route,
    {},
    {
      searchParams: {
        routine: routine ?? undefined,
        status: status ?? undefined,
        cursor: cursor ?? undefined,
      },
    },
  ).json(route.response);
}

export async function getFlowRunRuns(api: Api, flowRun: RunKey): Promise<RunRecord[]> {
  const route = RUN_ROUTES.getRunsPage;
  const { runs } = await requestRoute(
    api,
    route,
    {},
    { searchParams: { flowRun: formatRunKey(flowRun) } },
  ).json(route.response);
  return runs;
}

export async function searchRuns(api: Api, search: string): Promise<RunsPage> {
  const route = RUN_ROUTES.getRunsPage;
  return requestRoute(api, route, {}, { searchParams: { q: search } }).json(route.response);
}

async function getRun(api: Api, routine: RoutineName, id: RunId): Promise<RunRecord> {
  const route = RUN_ROUTES.getRun;
  return requestRoute(api, route, { routine, id }).json(route.response);
}

async function getRunTranscript(api: Api, routine: RoutineName, id: RunId): Promise<Transcript> {
  const route = RUN_ROUTES.getRunTranscript;
  return requestRoute(api, route, { routine, id }).json(route.response);
}

export async function getRunWithTranscript(
  api: Api,
  routine: RoutineName,
  id: RunId,
): Promise<RunWithTranscript> {
  const [run, transcript] = await Promise.all([
    getRun(api, routine, id),
    getRunTranscript(api, routine, id),
  ]);
  return { run, transcript };
}

export async function sendRunMessage(
  api: Api,
  routine: RoutineName,
  id: RunId,
  text: string,
  timing: MessageTiming = 'while_working',
): Promise<void> {
  const route = RUN_ROUTES.sendRunMessage;
  await requestRoute(api, route, { routine, id }, { json: { text, timing } }).json(route.response);
}

export async function allowBlockedActions(
  api: Api,
  routine: RoutineName,
  id: RunId,
): Promise<void> {
  const route = RUN_ROUTES.allowBlockedActions;
  await requestRoute(api, route, { routine, id }).json(route.response);
}

export async function sendWaitAction(
  api: Api,
  routine: RoutineName,
  id: RunId,
  action: UsageLimitWaitAction,
): Promise<void> {
  const route = RUN_ROUTES.sendWaitAction;
  await requestRoute(api, route, { routine, id, action }).json(route.response);
}

export async function removeRunWorktree(api: Api, routine: RoutineName, id: RunId): Promise<void> {
  const route = RUN_ROUTES.removeRunWorktree;
  await requestRoute(api, route, { routine, id }).json(route.response);
}
