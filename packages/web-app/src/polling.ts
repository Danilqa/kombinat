import { MINUTE_MS } from 'utils/date-time';

const ACTIVE_POLL_MS = 5000;
export const IDLE_POLL_MS = 15000;
export const CALENDAR_POLL_MS = MINUTE_MS;
export const RELEASES_POLL_MS = 5 * MINUTE_MS;

export interface PollingOptions {
  isPolling?: boolean;
}

export function getPollInterval(isActive: boolean): number {
  return isActive ? ACTIVE_POLL_MS : IDLE_POLL_MS;
}
