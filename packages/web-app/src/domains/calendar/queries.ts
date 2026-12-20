import {
  usePrefetchQuery,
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

const PLAN_FORECASTS_QUERY_KEY = [...CALENDAR_QUERY_KEY, 'forecast'];

function fetchPlanForecasts(): Promise<PlanForecast[]> {
  return getPlanForecasts(api);
}

export function usePlanForecasts({
  isPolling = false,
}: PollingOptions = {}): UseSuspenseQueryResult<PlanForecast[]> {
  return useSuspenseQuery({
    queryKey: PLAN_FORECASTS_QUERY_KEY,
    queryFn: fetchPlanForecasts,
    refetchInterval: isPolling ? CALENDAR_POLL_MS : false,
  });
}

// Loads the forecast before it is opened, so the panel opens at its full height.
export function usePrefetchPlanForecasts(): void {
  usePrefetchQuery({ queryKey: PLAN_FORECASTS_QUERY_KEY, queryFn: fetchPlanForecasts });
}
