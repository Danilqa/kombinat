import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQueries,
  useSuspenseQuery,
} from '@tanstack/react-query';
import type { RoutineName } from 'domains/routine/ids';
import {
  addRoutine,
  cancelOneTimeRun,
  cancelQueuedRun,
  cancelQueuedRuns,
  getRoutine,
  getRoutines,
  saveRoutineMemory,
  scheduleOneTimeRun,
  startRoutineRun,
  startRoutineRunWithPrompt,
} from 'domains/routine/requests';
import type { AddRoutineRequest, AddedRoutine, StartRunRequest } from 'domains/routine/types';
import type { RunId } from 'domains/run/ids';
import { getRunsPage } from 'domains/run/requests';
import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { toError } from 'utils/error';
import { api } from '@web-app/api';
import { getPollInterval, type PollingOptions } from '@web-app/polling';
import {
  QUERY_KEYS_OF_ROUTINE_LIST,
  QUERY_KEYS_OF_RUNNING_RUNS,
  QUERY_KEYS_OF_SCHEDULE,
  ROUTINES_QUERY_KEY,
  RUNS_QUERY_KEY,
  invalidateQueryKeys,
  toQueryKeysOfRoutineDetail,
} from '@web-app/query-keys';

export function useRoutines({ isPolling = false }: PollingOptions = {}) {
  return useSuspenseQuery({
    queryKey: ROUTINES_QUERY_KEY,
    queryFn: () => getRoutines(api),
    refetchInterval: isPolling
      ? query => getPollInterval(query.state.data?.some(routine => routine.running) === true)
      : false,
  });
}

export interface RoutinesRunsQuery {
  runs: RunRecord[];
  error: Error | null;
}

async function getFirstRunsOrError(
  routine: RoutineName,
  readPrevious: () => RoutinesRunsQuery | undefined,
): Promise<RoutinesRunsQuery> {
  try {
    const { runs } = await getRunsPage(api, routine, null);
    return { runs, error: null };
  } catch (error) {
    return { runs: readPrevious()?.runs ?? [], error: toError(error) };
  }
}

export function useRoutinesRuns(
  routines: RoutineName[],
  { isPolling = false }: PollingOptions = {},
): RoutinesRunsQuery {
  const queryClient = useQueryClient();
  return useSuspenseQueries({
    queries: routines.map(routine =>
      queryOptions({
        queryKey: [...RUNS_QUERY_KEY, { routine }, 'first-page'],
        queryFn: ({ queryKey }) =>
          getFirstRunsOrError(routine, () => queryClient.getQueryData<RoutinesRunsQuery>(queryKey)),
        refetchInterval: isPolling
          ? query => getPollInterval(query.state.data?.runs.some(checkIsRunActive) === true)
          : false,
      }),
    ),
    combine: results => ({
      runs: results.flatMap(({ data }) => data.runs),
      error: results.find(({ data }) => data.error !== null)?.data.error ?? null,
    }),
  });
}

export function useRoutine(name: RoutineName, { isPolling = false }: PollingOptions = {}) {
  return useSuspenseQuery({
    queryKey: [...ROUTINES_QUERY_KEY, name],
    queryFn: () => getRoutine(api, name),
    refetchInterval: isPolling
      ? query => getPollInterval(query.state.data?.running === true)
      : false,
  });
}

// onSuccess is a parameter of the hook, since one passed to mutate() waits for the queries to be
// read again and is dropped once the component unmounts.
export function useStartRoutineRun(routine: RoutineName, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request?: StartRunRequest) => startRoutineRun(api, routine, request),
    onSuccess: () => {
      onSuccess();
      return invalidateQueryKeys(queryClient, QUERY_KEYS_OF_RUNNING_RUNS);
    },
  });
}

interface RunWithPromptRequest {
  routine: RoutineName;
  prompt: string;
}

export function useStartRoutineRunWithPrompt(
  onSuccess: (runId: RunId, routine: RoutineName) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ routine, prompt }: RunWithPromptRequest) =>
      startRoutineRunWithPrompt(api, routine, prompt),
    onSuccess: (runId, { routine }) => {
      void invalidateQueryKeys(queryClient, QUERY_KEYS_OF_RUNNING_RUNS);
      onSuccess(runId, routine);
    },
  });
}

export function useScheduleOneTimeRun(routine: RoutineName, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (at: Date) => scheduleOneTimeRun(api, routine, at.toISOString()),
    onSuccess: () => {
      onSuccess();
      return invalidateQueryKeys(queryClient, QUERY_KEYS_OF_SCHEDULE);
    },
  });
}

export function useCancelOneTimeRun(routine: RoutineName, onSuccess: (at: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (at: string) => cancelOneTimeRun(api, routine, at),
    onSuccess: (_, at) => onSuccess(at),
    onSettled: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_SCHEDULE),
  });
}

export function useCancelQueuedRuns(routine: RoutineName, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelQueuedRuns(api, routine),
    onSuccess: () => onSuccess(),
    onSettled: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_RUNNING_RUNS),
  });
}

export function useCancelQueuedRun(routine: RoutineName, onSuccess: (id: RunId) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: RunId) => cancelQueuedRun(api, routine, id),
    onSuccess: (_, id) => onSuccess(id),
    onSettled: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_RUNNING_RUNS),
  });
}

export function useSaveRoutineMemory(routine: RoutineName) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => saveRoutineMemory(api, routine, text),
    onSettled: () => invalidateQueryKeys(queryClient, toQueryKeysOfRoutineDetail(routine)),
  });
}

export function useAddRoutine(onSuccess: (added: AddedRoutine) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: AddRoutineRequest) => addRoutine(api, request),
    onSuccess: added => {
      void invalidateQueryKeys(queryClient, QUERY_KEYS_OF_ROUTINE_LIST);
      onSuccess(added);
    },
  });
}
