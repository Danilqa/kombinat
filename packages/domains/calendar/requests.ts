import { requestRoute, type Api } from 'utils/api';

import { CALENDAR_ROUTES } from './routes';
import type { CalendarEntry, PlanForecast } from './types';

export async function getCalendar(api: Api, from: Date, to: Date): Promise<CalendarEntry[]> {
  const route = CALENDAR_ROUTES.getCalendar;
  return requestRoute(
    api,
    route,
    {},
    { searchParams: { from: from.toISOString(), to: to.toISOString() } },
  ).json(route.response);
}

export async function getPlanForecasts(api: Api): Promise<PlanForecast[]> {
  const route = CALENDAR_ROUTES.getPlanForecasts;
  return requestRoute(api, route, {}).json(route.response);
}
