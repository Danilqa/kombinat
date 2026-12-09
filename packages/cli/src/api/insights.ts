import { INSIGHTS_PERIOD_ERROR } from 'domains/insights/constants';
import type { INSIGHTS_ROUTES } from 'domains/insights/routes';
import { buildInsights, parseInsightsPeriod } from 'domains/insights/utils';
import { getDayWindowStart } from 'utils/date-time';
import { failWith, ok, type ApiResponse } from 'utils/response';

import { loadRoutines } from '../domains/routine/storage';
import { listRunsSince } from '../domains/run/storage';
import { readSettings } from '../domains/settings/storage';
import type { ApiHandlers } from './response';

function getInsights(url: URL): ApiResponse {
  const days = parseInsightsPeriod(url.searchParams);
  if (days === null) return failWith(INSIGHTS_PERIOD_ERROR);
  const now = new Date();
  const since = getDayWindowStart(now, days * 2);
  const runs = loadRoutines().flatMap(routine => listRunsSince(routine.name, since));
  return ok(buildInsights(runs, days, now, readSettings().runRetentionDays));
}

export const INSIGHTS_HANDLERS: ApiHandlers<typeof INSIGHTS_ROUTES> = {
  getInsights: (_, { url }) => getInsights(url),
};
