import { requestRoute, type Api } from 'utils/api';

import type { RunId } from '../run/ids';
import type { RoutineName } from './ids';
import { ROUTINE_ROUTES } from './routes';
import { startedRunWithIdSchema } from './schemas';
import type {
  AddRoutineRequest,
  AddedRoutine,
  MemoryRequest,
  OneTimeRunRequest,
  RoutineDetail,
  RoutineSummary,
  StartRunRequest,
} from './types';

export async function getRoutines(api: Api): Promise<RoutineSummary[]> {
  const route = ROUTINE_ROUTES.getRoutines;
  return requestRoute(api, route, {}).json(route.response);
}

// Writes routines/<name>.md from the template, and never replaces a file that exists.
export async function addRoutine(api: Api, body: AddRoutineRequest): Promise<AddedRoutine> {
  const route = ROUTINE_ROUTES.addRoutine;
  return requestRoute(api, route, {}, { json: body }).json(route.response);
}

export async function getRoutine(api: Api, name: RoutineName): Promise<RoutineDetail> {
  const route = ROUTINE_ROUTES.getRoutine;
  return requestRoute(api, route, { name }).json(route.response);
}

// Without runs and maxParallel, the routine's own apply.
export async function startRoutineRun(
  api: Api,
  name: RoutineName,
  body?: StartRunRequest,
): Promise<void> {
  const route = ROUTINE_ROUTES.startRoutineRun;
  await requestRoute(api, route, { name }, { json: body }).json(route.response);
}

export async function cancelQueuedRuns(api: Api, name: RoutineName): Promise<void> {
  const route = ROUTINE_ROUTES.cancelQueuedRuns;
  await requestRoute(api, route, { name }).json(route.response);
}

export async function cancelQueuedRun(api: Api, name: RoutineName, id: RunId): Promise<void> {
  const route = ROUTINE_ROUTES.cancelQueuedRun;
  await requestRoute(api, route, { name, id }).json(route.response);
}

export async function startRoutineRunWithPrompt(
  api: Api,
  name: RoutineName,
  prompt: string,
): Promise<RunId> {
  // A prompt written for this run runs once, whatever number of runs the routine makes.
  const body: StartRunRequest = { prompt, runs: 1 };
  const route = ROUTINE_ROUTES.startRoutineRun;
  const { runId } = await requestRoute(api, route, { name }, { json: body }).json(
    startedRunWithIdSchema,
  );
  return runId;
}

export async function scheduleOneTimeRun(api: Api, name: RoutineName, at: string): Promise<void> {
  const body: OneTimeRunRequest = { at };
  const route = ROUTINE_ROUTES.scheduleOneTimeRun;
  await requestRoute(api, route, { name }, { json: body }).json(route.response);
}

export async function cancelOneTimeRun(api: Api, name: RoutineName, at: string): Promise<void> {
  const body: OneTimeRunRequest = { at };
  const route = ROUTINE_ROUTES.cancelOneTimeRun;
  await requestRoute(api, route, { name }, { json: body }).json(route.response);
}

// Empty text clears the notes.
export async function saveRoutineMemory(api: Api, name: RoutineName, text: string): Promise<void> {
  const body: MemoryRequest = { text };
  const route = ROUTINE_ROUTES.saveRoutineMemory;
  await requestRoute(api, route, { name }, { json: body }).json(route.response);
}
