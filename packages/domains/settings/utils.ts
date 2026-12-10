import { match, P } from 'ts-pattern';

import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import { SETTINGS_ROUTES } from './routes';
import type { Settings } from './types';

export interface SettingsChange {
  settings: Settings;
}

export function getRunRetentionLabel(days: number | null): string {
  return match(days)
    .with(null, () => 'Forever')
    .with(7, () => '1 week')
    .with(30, () => '1 month')
    .with(90, () => '3 months')
    .with(P.number, count => `${count} days`)
    .exhaustive();
}

export function decideUpdateSettings(body: string): ApiError | SettingsChange {
  const settings = SETTINGS_ROUTES.updateSettings.body.safeParse(parseJson(body));
  if (!settings.success) {
    return toApiError(400, 'runRetentionDays must be a whole number of days or null');
  }
  return { settings: settings.data };
}
