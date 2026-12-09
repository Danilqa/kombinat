import type { z } from 'zod';

import type {
  insightsDaySchema,
  insightsMetricDaySchema,
  insightsMetricSchema,
  insightsPeriodSchema,
  insightsRoutineSchema,
  insightsSchema,
  insightsTotalsSchema,
} from './schemas';

export type Insights = z.infer<typeof insightsSchema>;
export type InsightsDay = z.infer<typeof insightsDaySchema>;
export type InsightsMetric = z.infer<typeof insightsMetricSchema>;
export type InsightsMetricDay = z.infer<typeof insightsMetricDaySchema>;
export type InsightsPeriod = z.infer<typeof insightsPeriodSchema>;
export type InsightsRoutine = z.infer<typeof insightsRoutineSchema>;
export type InsightsTotals = z.infer<typeof insightsTotalsSchema>;

export interface MetricBar {
  key: string;
  label: string;
  value: number;
  caption: string | null;
  isHighlighted: boolean;
}
