import { releaseVersionSchema } from 'domains/release/ids';
import type { RELEASE_ROUTES } from 'domains/release/routes';

import { getReleaseUpdate, skipRelease } from '../domains/release/releases';
import { fail, ok } from './response';
import type { ApiHandlers, ApiResponse } from './response';

export async function getReleases(): Promise<ApiResponse> {
  return ok(await getReleaseUpdate());
}

export function skipReleaseVersion(version: string): ApiResponse {
  const parsed = releaseVersionSchema.safeParse(version);
  if (!parsed.success) return fail(400, `${version} is not a release version`);
  skipRelease(parsed.data);
  return ok({ ok: true });
}

export const RELEASE_HANDLERS: ApiHandlers<typeof RELEASE_ROUTES> = {
  getReleaseUpdate: () => getReleases(),
  skipRelease: ({ version }) => skipReleaseVersion(version),
};
