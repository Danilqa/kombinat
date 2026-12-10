import { requestRoute, type Api } from 'utils/api';

import { INSIGHTS_ROUTES } from './routes';
import type { Insights, InsightsPeriod } from './types';

export async function getInsights(api: Api, days: InsightsPeriod): Promise<Insights> {
  const route = INSIGHTS_ROUTES.getInsights;
  return requestRoute(api, route, {}, { searchParams: { days } }).json(route.response);
}
