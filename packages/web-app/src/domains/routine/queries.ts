import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Query } from '@tanstack/react-query';
import { useRef } from 'react';
import type { RoutineName } from 'domains/routine/ids';
import {
  addRoutine,
  cancelOneTimeRun,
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
import type { RunRecord, RunsPage } from 'domains/run/types';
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
  return useQuery({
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
  isPending: boolean;
}

export function useRoutinesRuns(
  routines: RoutineName[],
  { isPolling = false }: PollingOptions = {},
): RoutinesRunsQuery {
  return useQueries({
    queries: routines.map(routine => ({
      queryKey: [...RUNS_QUERY_KEY, { routine }, 'first-page'],
      queryFn: () => getRunsPage(api, routine, null),
      refetchInterval: isPolling
        ? (query: Query<RunsPage>) =>
            getPollInterval(query.state.data?.runs.some(checkIsRunActive) === true)
        : false,
    })),
    combine: results => ({
      runs: results.flatMap(({ data }) => data?.runs ?? []),
      error: results.find(({ error }) => error !== null)?.error ?? null,
      isPending: results.some(({ isPending }) => isPending),
    }),
  });
}

interface RoutineQueryOptions extends PollingOptions {
  isEnabled?: boolean;
}

export function useRoutine(
  name: RoutineName,
  { isPolling = false, isEnabled = true }: RoutineQueryOptions = {},
) {
  return useQuery({
    queryKey: [...ROUTINES_QUERY_KEY, name],
    queryFn: () => getRoutine(api, name),
    refetchInterval: isPolling
      ? query => getPollInterval(query.state.data?.running === true)
      : false,
    enabled: isEnabled,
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

export function useSaveRoutineMemory(routine: RoutineName) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => saveRoutineMemory(api, routine, text),
    onSettled: () => invalidateQueryKeys(queryClient, toQueryKeysOfRoutineDetail(routine)),
  });
}

export function useAddRoutine(onSuccess: (added: AddedRoutine) => void) {
  const queryClient = useQueryClient();
  // isPending changes only after a render. Without the ref, a double click sends the request twice.
  const isSendingRef = useRef(false);
  const mutation = useMutation({
    mutationFn: (request: AddRoutineRequest) => addRoutine(api, request),
    onSuccess: added => {
      void invalidateQueryKeys(queryClient, QUERY_KEYS_OF_ROUTINE_LIST);
      onSuccess(added);
    },
    onError: () => {
      isSendingRef.current = false;
    },
  });

  function addOnce(request: AddRoutineRequest) {
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    mutation.mutate(request);
  }

  return { ...mutation, mutate: addOnce };
}
