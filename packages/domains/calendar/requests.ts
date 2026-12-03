import { z } from 'zod';

import type { Api } from 'utils/api';

import { calendarEntrySchema, planForecastSchema } from './schemas';
import type { CalendarEntry, PlanForecast } from './types';

export async function getCalendar(api: Api, from: Date, to: Date): Promise<CalendarEntry[]> {
  return api
    .get('/api/calendar', { searchParams: { from: from.toISOString(), to: to.toISOString() } })
    .json(z.array(calendarEntrySchema));
}

export async function getPlanForecasts(api: Api): Promise<PlanForecast[]> {
  return api.get('/api/calendar/forecast').json(z.array(planForecastSchema));
}
