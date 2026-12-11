import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { isMatching } from 'ts-pattern';

import { getInbox, markRunsRead, setNotifyLevel } from 'domains/inbox/requests';
import type { Inbox, InboxRunKey, NotifyLevel } from 'domains/inbox/types';
import type { RoutineName } from 'domains/routine/ids';
import { getRoutines } from 'domains/routine/requests';
import { api } from '@web-app/api';
import { useIsInstalledApp, useNotificationPermission } from '@web-app/hooks';
import { IDLE_POLL_MS, type PollingOptions } from '@web-app/polling';
import {
  INBOX_QUERY_KEY,
  QUERY_KEYS_OF_INBOX,
  ROUTINES_QUERY_KEY,
  invalidateQueryKeys,
} from '@web-app/query-keys';

export function useInbox({ isPolling = false }: PollingOptions = {}) {
  const queryClient = useQueryClient();
  const isInstalledApp = useIsInstalledApp();
  const [access] = useNotificationPermission();
  const notify = queryClient.getQueryData<Inbox>(INBOX_QUERY_KEY)?.notify ?? {};
  const isNotifying = Object.keys(notify).length > 0 && isMatching('granted', access);
  return useQuery({
    queryKey: INBOX_QUERY_KEY,
    queryFn: () => getInbox(api),
    refetchInterval: isPolling ? IDLE_POLL_MS : false,
    // The installed app keeps polling in the background, so the badge on its icon stays current,
    // and so does a tab that shows notifications.
    refetchIntervalInBackground: isInstalledApp || isNotifying,
  });
}

export function useMarkRunsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (runs: InboxRunKey[]) => markRunsRead(api, runs),
    onSuccess: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_INBOX),
  });
}

export function useSetNotifyLevel(routine: RoutineName) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (level: NotifyLevel) => setNotifyLevel(api, routine, level),
    onSuccess: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_INBOX),
  });
}

export function useInboxRoutines() {
  return useSuspenseQuery({ queryKey: ROUTINES_QUERY_KEY, queryFn: () => getRoutines(api) });
}
