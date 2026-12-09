import { defineRoute } from 'utils/route';
import { okSchema } from 'utils/response';

import { releaseUpdateSchema } from './schemas';

export const RELEASE_ROUTES = {
  getReleaseUpdate: defineRoute({
    method: 'GET',
    path: '/api/releases',
    body: null,
    response: releaseUpdateSchema,
  }),
  skipRelease: defineRoute({
    method: 'POST',
    path: '/api/releases/:version/skip',
    body: null,
    response: okSchema,
  }),
};
