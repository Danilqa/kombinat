import { z } from 'zod';

import { defineRoute } from 'utils/route';

import { calendarEntrySchema, planForecastSchema } from './schemas';

export const CALENDAR_ROUTES = {
  getCalendar: defineRoute({
    method: 'GET',
    path: '/api/calendar',
    body: null,
    response: z.array(calendarEntrySchema),
  }),
  getPlanForecasts: defineRoute({
    method: 'GET',
    path: '/api/calendar/forecast',
    body: null,
    response: z.array(planForecastSchema),
  }),
};
