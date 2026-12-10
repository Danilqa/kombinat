import { requestRoute, type Api } from 'utils/api';

import { SETTINGS_ROUTES } from './routes';
import type { Settings } from './types';

export async function getSettings(api: Api): Promise<Settings> {
  const route = SETTINGS_ROUTES.getSettings;
  return requestRoute(api, route, {}).json(route.response);
}

export async function updateSettings(api: Api, settings: Settings): Promise<Settings> {
  const route = SETTINGS_ROUTES.updateSettings;
  return requestRoute(api, route, {}, { json: settings }).json(route.response);
}
