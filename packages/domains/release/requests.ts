import { requestRoute, type Api } from 'utils/api';

import { GITHUB_RELEASES_PATH } from './constants';
import type { ReleaseVersion } from './ids';
import { RELEASE_ROUTES } from './routes';
import { githubReleasesSchema } from './schemas';
import type { ChangelogRelease, GithubRelease, ReleaseUpdate } from './types';
import { parseChangelog } from './utils';

export async function getReleaseUpdate(api: Api): Promise<ReleaseUpdate> {
  const route = RELEASE_ROUTES.getReleaseUpdate;
  return requestRoute(api, route, {}).json(route.response);
}

export async function skipRelease(api: Api, version: ReleaseVersion): Promise<void> {
  const route = RELEASE_ROUTES.skipRelease;
  await requestRoute(api, route, { version }).json(route.response);
}

async function getGithubReleases(github: Api): Promise<GithubRelease[]> {
  return github
    .get(GITHUB_RELEASES_PATH, { searchParams: { per_page: 100 } })
    .json(githubReleasesSchema);
}

// Takes an api of https://api.github.com rather than of the daemon.
export async function getChangelog(github: Api): Promise<ChangelogRelease[]> {
  return parseChangelog(await getGithubReleases(github));
}
