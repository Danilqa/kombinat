import type { QueryClient } from '@tanstack/react-query';
import type { RoutineName } from 'domains/routine/ids';

export const AGENTS_QUERY_KEY = ['agents'];
export const APPROVALS_QUERY_KEY = ['approvals'];
export const CALENDAR_QUERY_KEY = ['calendar'];
export const INBOX_QUERY_KEY = ['inbox'];
export const INSIGHTS_QUERY_KEY = ['insights'];
export const RELEASES_QUERY_KEY = ['releases'];
export const ROUTINES_QUERY_KEY = ['routines'];
export const RUNS_QUERY_KEY = ['runs'];
export const SETTINGS_QUERY_KEY = ['settings'];
export const STATUS_QUERY_KEY = ['status'];

export const QUERY_KEYS_OF_ROUTINE_LIST = [
  ROUTINES_QUERY_KEY,
  CALENDAR_QUERY_KEY,
  STATUS_QUERY_KEY,
  INBOX_QUERY_KEY,
  INSIGHTS_QUERY_KEY,
];
export const QUERY_KEYS_OF_SCHEDULE = [ROUTINES_QUERY_KEY, CALENDAR_QUERY_KEY];
export const QUERY_KEYS_OF_RUNNING_RUNS = [
  ROUTINES_QUERY_KEY,
  RUNS_QUERY_KEY,
  CALENDAR_QUERY_KEY,
  STATUS_QUERY_KEY,
];
export const QUERY_KEYS_OF_REPLYING_RUNS = [
  ROUTINES_QUERY_KEY,
  RUNS_QUERY_KEY,
  STATUS_QUERY_KEY,
  INBOX_QUERY_KEY,
];
export const QUERY_KEYS_OF_WAITING_RUNS = [
  ROUTINES_QUERY_KEY,
  RUNS_QUERY_KEY,
  CALENDAR_QUERY_KEY,
  STATUS_QUERY_KEY,
  INBOX_QUERY_KEY,
];
export const QUERY_KEYS_OF_RUN_RETENTION = [
  ROUTINES_QUERY_KEY,
  RUNS_QUERY_KEY,
  CALENDAR_QUERY_KEY,
  INBOX_QUERY_KEY,
  INSIGHTS_QUERY_KEY,
];
export const QUERY_KEYS_OF_RUN_DETAIL = [RUNS_QUERY_KEY];
export const QUERY_KEYS_OF_INBOX = [INBOX_QUERY_KEY];
export const QUERY_KEYS_OF_RELEASES = [RELEASES_QUERY_KEY];
export const QUERY_KEYS_OF_APPROVALS = [
  APPROVALS_QUERY_KEY,
  RUNS_QUERY_KEY,
  ROUTINES_QUERY_KEY,
  INBOX_QUERY_KEY,
  STATUS_QUERY_KEY,
];

export function toQueryKeysOfRoutineDetail(routine: RoutineName): string[][] {
  return [[...ROUTINES_QUERY_KEY, routine]];
}

export function invalidateQueryKeys(queryClient: QueryClient, queryKeys: string[][]) {
  return Promise.all(queryKeys.map(queryKey => queryClient.invalidateQueries({ queryKey })));
}
