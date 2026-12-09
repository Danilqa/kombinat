import type { SETTINGS_ROUTES } from 'domains/settings/routes';
import { settingsSchema } from 'domains/settings/schemas';
import { parseJson } from 'utils/json';

import { deleteExpiredRuns } from '../domains/run/retention';
import { readSettings, writeSettings } from '../domains/settings/storage';
import { deleteExpiredWebhookCalls } from '../domains/webhook/call-log';
import { fail, ok } from './response';
import type { ApiHandlers, ApiResponse } from './response';

export function getSettings(): ApiResponse {
  return ok(readSettings());
}

export function updateSettings(body: Buffer): ApiResponse {
  const settings = settingsSchema.safeParse(parseJson(body.toString('utf8')));
  if (!settings.success) {
    return fail(400, 'runRetentionDays must be a whole number of days or null');
  }
  writeSettings(settings.data);
  deleteExpiredRuns();
  deleteExpiredWebhookCalls();
  return ok(settings.data);
}

export const SETTINGS_HANDLERS: ApiHandlers<typeof SETTINGS_ROUTES> = {
  getSettings: () => getSettings(),
  updateSettings: (_, context) => updateSettings(context.request.body),
};
