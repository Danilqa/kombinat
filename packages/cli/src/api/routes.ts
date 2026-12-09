import { API_ROUTES } from 'domains/api/routes';
import { NOT_FOUND_ERROR } from 'utils/response';
import { dispatchRoute } from 'utils/route';
import type { RouteRequest } from 'utils/route';

import { AGENT_HANDLERS } from './agent';
import { CALENDAR_HANDLERS } from './calendar';
import { DAEMON_HANDLERS } from './daemon';
import { INBOX_HANDLERS } from './inbox';
import { INSIGHTS_HANDLERS } from './insights';
import { RELEASE_HANDLERS } from './release';
import { failWith } from './response';
import type { ApiContext, ApiHandlers, ApiResponse } from './response';
import { ROUTINE_HANDLERS } from './routine';
import { RUN_HANDLERS } from './run';
import { SETTINGS_HANDLERS } from './settings';

const API_HANDLERS: ApiHandlers<typeof API_ROUTES> = {
  ...AGENT_HANDLERS,
  ...DAEMON_HANDLERS,
  ...SETTINGS_HANDLERS,
  ...RELEASE_HANDLERS,
  ...RUN_HANDLERS,
  ...ROUTINE_HANDLERS,
  ...CALENDAR_HANDLERS,
  ...INBOX_HANDLERS,
  ...INSIGHTS_HANDLERS,
};

export function routeApi(
  request: RouteRequest,
  context: ApiContext,
): ApiResponse | Promise<ApiResponse> {
  return dispatchRoute(API_ROUTES, API_HANDLERS, request, context) ?? failWith(NOT_FOUND_ERROR);
}
