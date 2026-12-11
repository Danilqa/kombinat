import { useSuspenseQuery } from '@tanstack/react-query';
import { GITHUB_RELEASES_PATH } from 'domains/release/constants';
import { getChangelog, getSavedChangelog } from 'domains/release/requests';
import { createApi } from 'utils/api';

const site = createApi({ timeoutMs: 10_000 });
const github = createApi({ baseUrl: 'https://api.github.com', timeoutMs: 10_000 });

// GitHub allows a visitor 60 calls an hour, so it only stands in when the build saved no releases, as in dev.
export function useChangelog() {
  return useSuspenseQuery({
    queryKey: [GITHUB_RELEASES_PATH],
    queryFn: () => getSavedChangelog(site).catch(() => getChangelog(github)),
    staleTime: Infinity,
  });
}
