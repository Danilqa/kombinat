import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReleaseVersion } from 'domains/release/ids';
import { getReleaseUpdate, skipRelease } from 'domains/release/requests';
import type { ReleaseUpdate } from 'domains/release/types';
import { api } from '@web-app/api';
import { RELEASES_POLL_MS, type PollingOptions } from '@web-app/polling';
import {
  QUERY_KEYS_OF_RELEASES,
  RELEASES_QUERY_KEY,
  invalidateQueryKeys,
} from '@web-app/query-keys';

export function useReleaseUpdate({ isPolling = false }: PollingOptions = {}) {
  return useQuery({
    queryKey: RELEASES_QUERY_KEY,
    queryFn: () => getReleaseUpdate(api),
    refetchInterval: isPolling ? RELEASES_POLL_MS : false,
  });
}

// The version counts as skipped at once, before the daemon has saved it.
export function useSkipRelease() {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: (version: ReleaseVersion) => skipRelease(api, version),
    onSettled: () => invalidateQueryKeys(queryClient, QUERY_KEYS_OF_RELEASES),
  });
  return (version: ReleaseVersion) => {
    queryClient.setQueryData<ReleaseUpdate>(
      RELEASES_QUERY_KEY,
      current => current && { ...current, skippedVersion: version },
    );
    mutate(version);
  };
}
