import {
  useQuery,
  useSuspenseQuery,
  type UseQueryResult,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query';
import { getCalendar, getPlanForecasts } from 'domains/calendar/requests';
import type { CalendarEntry, PlanForecast } from 'domains/calendar/types';
import { addDays } from 'utils/date-time';
import { api } from '@web-app/api';
import { CALENDAR_POLL_MS, type PollingOptions } from '@web-app/polling';
import { CALENDAR_QUERY_KEY } from '@web-app/query-keys';

export function useCalendarWeek(
  weekStart: Date,
  { isPolling = false }: PollingOptions = {},
): UseQueryResult<CalendarEntry[]> {
  return useQuery({
    queryKey: [...CALENDAR_QUERY_KEY, weekStart.toISOString()],
    queryFn: () => getCalendar(api, weekStart, addDays(weekStart, 7)),
    refetchInterval: isPolling ? CALENDAR_POLL_MS : false,
  });
}

export function usePlanForecasts({
  isPolling = false,
}: PollingOptions = {}): UseSuspenseQueryResult<PlanForecast[]> {
  return useSuspenseQuery({
    queryKey: [...CALENDAR_QUERY_KEY, 'forecast'],
    queryFn: () => getPlanForecasts(api),
    refetchInterval: isPolling ? CALENDAR_POLL_MS : false,
  });
}
