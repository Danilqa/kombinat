import type { SETTINGS_ROUTES } from 'domains/settings/routes';
import { decideUpdateSettings } from 'domains/settings/utils';
import { checkIsApiError } from 'utils/response';

import { deleteExpiredRuns } from '../domains/run/retention';
import { readSettings, writeSettings } from '../domains/settings/storage';
import { deleteExpiredWebhookCalls } from '../domains/webhook/call-log';
import { failWith, ok } from './response';
import type { ApiHandlers, ApiResponse } from './response';

export function getSettings(): ApiResponse {
  return ok(readSettings());
}

export function updateSettings(body: Buffer): ApiResponse {
  const change = decideUpdateSettings(body.toString('utf8'));
  if (checkIsApiError(change)) return failWith(change);
  writeSettings(change.settings);
  deleteExpiredRuns();
  deleteExpiredWebhookCalls();
  return ok(change.settings);
}

export const SETTINGS_HANDLERS: ApiHandlers<typeof SETTINGS_ROUTES> = {
  getSettings: () => getSettings(),
  updateSettings: (_, context) => updateSettings(context.request.body),
};
