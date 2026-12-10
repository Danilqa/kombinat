import type { SETTINGS_ROUTES } from 'domains/settings/routes';
import { decideUpdateSettings } from 'domains/settings/utils';
import { checkIsApiError, failWith, ok, type ApiResponse } from 'utils/response';

import { deleteExpiredRunsOutsideReview } from '../domains/approval/retention';
import { readSettings, writeSettings } from '../domains/settings/storage';
import { deleteExpiredWebhookCalls } from '../domains/webhook/call-log';
import type { ApiHandlers } from './response';

function getSettings(): ApiResponse {
  return ok(readSettings());
}

function updateSettings(body: Buffer): ApiResponse {
  const change = decideUpdateSettings(body.toString('utf8'));
  if (checkIsApiError(change)) return failWith(change);
  writeSettings(change.settings);
  deleteExpiredRunsOutsideReview();
  deleteExpiredWebhookCalls();
  return ok(change.settings);
}

export const SETTINGS_HANDLERS: ApiHandlers<typeof SETTINGS_ROUTES> = {
  getSettings: () => getSettings(),
  updateSettings: (_, context) => updateSettings(context.request.body),
};
