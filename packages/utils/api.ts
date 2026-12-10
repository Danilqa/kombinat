import ky, { isHTTPError, type KyInstance, type Options, type ResponsePromise } from 'ky';

import { errorBodySchema } from './response';
import { getRoutePath } from './route';
import type { RouteParams, RouteTarget } from './route';

export type Api = KyInstance;

interface ApiOptions {
  baseUrl?: string;
  timeoutMs?: number;
  networkErrorMessage?: string;
  headers?: Record<string, string>;
}

export function createApi({
  baseUrl,
  timeoutMs,
  networkErrorMessage,
  headers,
}: ApiOptions = {}): Api {
  return ky.create({
    // Not ky's baseUrl, which drops a path in the base URL when a request path starts with a slash.
    prefix: baseUrl,
    headers,
    // ky retries a failed GET twice by default. A failure reaches the caller at once.
    retry: 0,
    // ky gives up after 10 seconds by default, which the first GET /api/releases can take.
    // A caller's limit covers the whole request, the body too.
    timeout: false,
    totalTimeout: timeoutMs ?? false,
    hooks: {
      beforeError: [
        ({ error }) => {
          if (isHTTPError(error)) {
            const body = errorBodySchema.safeParse(error.data);
            error.message = body.success
              ? body.data.error
              : `${error.response.status} ${error.response.statusText}`;
            return error;
          }
          return networkErrorMessage === undefined
            ? error
            : new Error(networkErrorMessage, { cause: error });
        },
      ],
    },
  });
}

export function requestRoute<Path extends string>(
  api: Api,
  route: RouteTarget<Path>,
  params: RouteParams<Path>,
  options: Options = {},
): ResponsePromise {
  return api(getRoutePath(route, params), { ...options, method: route.method });
}
