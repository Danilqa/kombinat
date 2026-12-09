import { requestRoute, type Api } from 'utils/api';

import type { RoutineName } from '../routine/ids';
import { INBOX_ROUTES } from './routes';
import type { Inbox, InboxRunKey, NotifyLevel } from './types';

export async function getInbox(api: Api): Promise<Inbox> {
  const route = INBOX_ROUTES.getInbox;
  return requestRoute(api, route, {}).json(route.response);
}

export async function markRunsRead(api: Api, runs: InboxRunKey[]): Promise<void> {
  const route = INBOX_ROUTES.markRunsRead;
  await requestRoute(api, route, {}, { json: { runs } }).json(route.response);
}

export async function setNotifyLevel(
  api: Api,
  routine: RoutineName,
  level: NotifyLevel,
): Promise<void> {
  const route = INBOX_ROUTES.setNotifyLevel;
  await requestRoute(api, route, { name: routine }, { json: { level } }).json(route.response);
}
