import { CALENDAR_RANGE_ERROR } from 'domains/calendar/constants';
import { buildPlanForecasts } from 'domains/calendar/forecast';
import type { CALENDAR_ROUTES } from 'domains/calendar/routes';
import { buildCalendar, parseCalendarRange } from 'domains/calendar/utils';
import { failWith, ok, type ApiResponse } from 'utils/response';

import { readPlanUsage } from '../domains/agent/storage';
import { loadRoutines } from '../domains/routine/storage';
import { listAllRuns } from '../domains/run/storage';
import { readOneTimeRuns } from '../domains/scheduler/storage';
import type { ApiHandlers } from './response';

function getCalendar(url: URL): ApiResponse {
  const range = parseCalendarRange(url.searchParams);
  if (range === null) return failWith(CALENDAR_RANGE_ERROR);
  return ok(buildCalendar(loadRoutines(), listAllRuns(), readOneTimeRuns(), range.from, range.to));
}

function getPlanForecasts(): ApiResponse {
  return ok(
    buildPlanForecasts(loadRoutines(), listAllRuns(), readOneTimeRuns(), account =>
      readPlanUsage('claude', account),
    ),
  );
}

export const CALENDAR_HANDLERS: ApiHandlers<typeof CALENDAR_ROUTES> = {
  getCalendar: (_, { url }) => getCalendar(url),
  getPlanForecasts: () => getPlanForecasts(),
};
