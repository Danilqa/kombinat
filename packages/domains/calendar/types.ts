import type { z } from 'zod';

import type { AccountName } from '../agent/ids';
import type { AgentName } from '../agent/types';
import type { ScheduledRoutine } from '../scheduler/types';
import type {
  calendarEntrySchema,
  forecastWaitingRunSchema,
  planEstimateSchema,
  planForecastSchema,
  plannedCalendarEntrySchema,
  routineForecastSchema,
  runCalendarEntrySchema,
} from './schemas';

export type CalendarEntry = z.infer<typeof calendarEntrySchema>;
export type RunCalendarEntry = z.infer<typeof runCalendarEntrySchema>;
export type PlannedCalendarEntry = z.infer<typeof plannedCalendarEntrySchema>;
export type ForecastWaitingRun = z.infer<typeof forecastWaitingRunSchema>;
export type RoutineForecast = z.infer<typeof routineForecastSchema>;
export type PlanEstimate = z.infer<typeof planEstimateSchema>;
export type PlanForecast = z.infer<typeof planForecastSchema>;

export interface CalendarRoutine extends ScheduledRoutine {
  timeoutMinutes: number;
}

export interface CalendarRange {
  from: Date;
  to: Date;
}

export interface PlannedLength {
  minutes: number;
  estimated: boolean;
}

export interface ForecastRoutine extends CalendarRoutine {
  agent: AgentName;
  account: AccountName | null;
}
