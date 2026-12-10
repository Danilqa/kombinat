import { defineRoute } from 'utils/route';

import { settingsSchema } from './schemas';

export const SETTINGS_ROUTES = {
  getSettings: defineRoute({
    method: 'GET',
    path: '/api/settings',
    body: null,
    response: settingsSchema,
  }),
  updateSettings: defineRoute({
    method: 'PUT',
    path: '/api/settings',
    body: settingsSchema,
    response: settingsSchema,
  }),
};
