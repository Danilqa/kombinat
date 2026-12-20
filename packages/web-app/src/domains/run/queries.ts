import {
  useMutation,
  useQueryClient,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { InfiniteData, QueryKey } from '@tanstack/react-query';

import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import {
  allowBlockedActions,
  getFlowRunRuns,
  getRunsPage,
  getRunWithTranscript,
  removeRunWorktree,
  searchRuns,
  sendRunMessage,
  sendWaitAction,
} from 'domains/run/requests';
import { formatRunKey } from 'domains/run/run-key';
import { compareRunsByNewest } from 'domains/run/runs-page';
import { checkIsRunActive } from 'domains/run/status';
import type {
  RunKey,
  RunMessage,
  RunRecord,
  RunsCursor,
  RunsPage,
  RunStatus,
  UsageLimitWaitAction,
} from 'domains/run/types';
import { api } from '@web-app/api';
import { getPollInterval, type PollingOptions } from '@web-app/polling';
import {
  QUERY_KEYS_OF_REPLYING_RUNS,
  QUERY_KEYS_OF_RUN_DETAIL,
  QUERY_KEYS_OF_WAITING_RUNS,
  RUNS_QUERY_KEY,
  invalidateQueryKeys,
} from '@web-app/query-keys';

// A run writes its record once its before hook is done, which takes up to three minutes.
const START_RETRIES = 200;
const START_RETRY_MS = 1000;

interface LoadedRuns {
  runs: RunRecord[];
  total: number;
}

export interface RunsQuery {
  data: LoadedRuns;
  error: Error | null;
  nextPageError: Error | null;
  isFetchingNextPage: boolean;
  loadNextPage: () => void;
}

function checkHasActiveRun(data: InfiniteData<RunsPage> | undefined): boolean {
  return data?.pages.some(page => page.runs.some(checkIsRunActive)) === true;
}

function checkIsBehind(loadedRun: RunRecord | undefined, latestRun: RunRecord | null): boolean {
  if (latestRun === null) return false;
  if (loadedRun === undefined) return true;
  return compareRunsByNewest(latestRun, loadedRun) < 0 || loadedRun.status !== latestRun.status;
}

function toLoadedRuns(data: InfiniteData<RunsPage>): LoadedRuns {
  return { runs: data.pages.flatMap(page => page.runs), total: data.pages[0]?.total ?? 0 };
}

interface RunsQueryOptions extends PollingOptions {
  latestRun?: RunRecord | null;
  status?: RunStatus | null;
}

export function useRuns(
  routine: RoutineName | null,
  { latestRun = null, status = null, isPolling = false }: RunsQueryOptions = {},
): RunsQuery {
  const [endReachedAt, setEndReachedAt] = useState<string | null>(null);
  const query = useSuspenseInfiniteQuery<RunsPage, Error, LoadedRuns, QueryKey, RunsCursor | null>({
    queryKey: [...RUNS_QUERY_KEY, { routine, status }],
    queryFn: ({ pageParam }) => getRunsPage(api, routine, pageParam, status),
    initialPageParam: null,
    getNextPageParam: page => page.nextCursor,
    select: toLoadedRuns,
    refetchInterval: isPolling
      ? runsQuery => getPollInterval(checkHasActiveRun(runsQuery.state.data))
      : false,
  });
  const { data, error, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = query;
  // The routine query can see a new run, or the end of one, before these pages do.
  const isBehind = checkIsBehind(data.runs[0], latestRun);
  useEffect(() => {
    if (isBehind) void refetch();
  }, [isBehind, refetch]);
  const loadedEnd = `${routine}/${status}/${data.runs.length}`;
  const isNextPageDue =
    hasNextPage && !isFetchingNextPage && error === null && endReachedAt === loadedEnd;
  // The table reports each filter's end once, and a refetch can drop a page between two renders.
  useEffect(() => {
    if (isNextPageDue) void fetchNextPage();
  });
  return {
    data,
    error: query.isFetchNextPageError ? null : error,
    nextPageError: query.isFetchNextPageError ? error : null,
    isFetchingNextPage,
    loadNextPage: () => setEndReachedAt(loadedEnd),
  };
}

export function useFlowRunRuns(flowRun: RunKey, { isPolling = false }: PollingOptions = {}) {
  return useSuspenseQuery({
    queryKey: [...RUNS_QUERY_KEY, { flowRun: formatRunKey(flowRun) }],
    queryFn: () => getFlowRunRuns(api, flowRun),
    refetchInterval: isPolling
      ? query => getPollInterval(query.state.data?.some(checkIsRunActive) === true)
      : false,
  });
}

export function useRunsSearch(search: string) {
  return useSuspenseQuery({
    queryKey: [...RUNS_QUERY_KEY, { search }],
    queryFn: () => searchRuns(api, search),
  });
}

interface RunQueryOptions extends PollingOptions {
  isStarting: boolean;
}

export function useRun(
  routine: RoutineName,
  id: RunId,
  { isStarting, isPolling = false }: RunQueryOptions,
) {
  return useSuspenseQuery({
    queryKey: [...RUNS_QUERY_KEY, routine, id],
    queryFn: () => getRunWithTranscript(api, routine, id),
    refetchInterval: isPolling
      ? query =>
          getPollInterval(query.state.data !== undefined && checkIsRunActive(query.state.data.run))
      : false,
    retry: isStarting && START_RETRIES,
    retryDelay: START_RETRY_MS,
  });
}

// onSuccess is a parameter of the hook, since one passed to mutate() waits for the queries to be
// read again and is dropped once the component unmounts.
export function useSendRunMessage(routine: RoutineName, id: RunId, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ text, timing }: RunMessage) => sendRunMessage(api, routine, id, text, timing),
    onSuccess: () => {
      onSuccess();
      return invalidateQueryKeys(queryClient, QUERY_KEYS_OF_REPLYING_RUNS);
    },
  });
}

export function useAllowBlockedActions(routine: RoutineName, id: RunId, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => allowBlockedActions(api, routine, id),
    onSuccess: () => {
      onSuccess();
      return invalidateQueryKeys(queryClient, QUERY_KEYS_OF_REPLYING_RUNS);
    },
  });
}

export function useSendWaitAction(
  routine: RoutineName,
  id: RunId,
  onSuccess: (action: UsageLimitWaitAction) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: UsageLimitWaitAction) => sendWaitAction(api, routine, id, action),
    onSuccess: (_, action) => {
      onSuccess(action);
      return invalidateQueryKeys(queryClient, QUERY_KEYS_OF_WAITING_RUNS);
    },
  });
}

export function useRemoveRunWorktree(routine: RoutineName, id: RunId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => removeRunWorktree(api, routine, id),
    onSuccess: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_RUN_DETAIL),
  });
}
