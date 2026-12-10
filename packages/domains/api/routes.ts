import { AGENT_ROUTES } from '../agent/routes';
import { APPROVAL_ROUTES } from '../approval/routes';
import { CALENDAR_ROUTES } from '../calendar/routes';
import { DAEMON_ROUTES, DAEMON_STREAM_ROUTES } from '../daemon/routes';
import { INBOX_ROUTES } from '../inbox/routes';
import { INSIGHTS_ROUTES } from '../insights/routes';
import { RELEASE_ROUTES } from '../release/routes';
import { ROUTINE_ROUTES } from '../routine/routes';
import { RUN_ROUTES } from '../run/routes';
import { SETTINGS_ROUTES } from '../settings/routes';

export const API_PATH_PREFIX = '/api/';

export const API_ROUTES = {
  ...AGENT_ROUTES,
  ...DAEMON_ROUTES,
  ...SETTINGS_ROUTES,
  ...RELEASE_ROUTES,
  ...RUN_ROUTES,
  ...APPROVAL_ROUTES,
  ...ROUTINE_ROUTES,
  ...CALENDAR_ROUTES,
  ...INBOX_ROUTES,
  ...INSIGHTS_ROUTES,
};

export const API_STREAM_ROUTES = {
  ...DAEMON_STREAM_ROUTES,
};
