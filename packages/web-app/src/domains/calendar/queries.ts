import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getCalendar, getPlanForecasts } from 'domains/calendar/requests';
import type { CalendarEntry, PlanForecast } from 'domains/calendar/types';
import { MINUTE_MS, addDays } from 'utils/date-time';
import { api } from '@web-app/api';
import { CALENDAR_QUERY_KEY } from '@web-app/query-keys';

const POLL_MS = MINUTE_MS;

export function useCalendarWeek(
  weekStart: Date,
  isPolling: boolean,
): UseQueryResult<CalendarEntry[]> {
  return useQuery({
    queryKey: [...CALENDAR_QUERY_KEY, weekStart.toISOString()],
    queryFn: () => getCalendar(api, weekStart, addDays(weekStart, 7)),
    refetchInterval: isPolling ? POLL_MS : false,
  });
}

export function usePlanForecasts(isPolling: boolean): UseQueryResult<PlanForecast[]> {
  return useQuery({
    queryKey: [...CALENDAR_QUERY_KEY, 'forecast'],
    queryFn: () => getPlanForecasts(api),
    refetchInterval: isPolling ? POLL_MS : false,
  });
}
