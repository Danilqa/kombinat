import type { z } from 'zod';

import type { AccountName } from '../agent/ids';
import type { AgentName } from '../agent/types';
import type { RoutineName } from '../routine/ids';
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

export interface ScheduledRoutine {
  name: RoutineName;
  schedule: string | null;
  enabled: boolean;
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

export interface ForecastRoutine extends ScheduledRoutine {
  agent: AgentName;
  account: AccountName | null;
}

export interface PlannedStarts {
  scheduled: Date[];
  once: Date[];
}
