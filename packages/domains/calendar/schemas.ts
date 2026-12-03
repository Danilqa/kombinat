import { z } from 'zod';

import { accountNameSchema } from '../agent/ids';
import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { runStatusSchema, runTriggerSchema } from '../run/schemas';
import { calendarEntryIdSchema } from './ids';

const calendarEntryBase = {
  id: calendarEntryIdSchema,
  routine: routineNameSchema,
  start: z.string(),
  end: z.string(),
  estimated: z.boolean(),
  overlaps: z.array(calendarEntryIdSchema),
};

export const runCalendarEntrySchema = z.object({
  ...calendarEntryBase,
  kind: z.literal('run'),
  status: runStatusSchema,
  runId: runIdSchema,
  trigger: runTriggerSchema,
});

export const plannedCalendarEntrySchema = z.object({
  ...calendarEntryBase,
  kind: z.literal('planned'),
  status: z.null(),
  runId: z.null(),
  trigger: z.null(),
});

export const calendarEntrySchema = z.discriminatedUnion('kind', [
  runCalendarEntrySchema,
  plannedCalendarEntrySchema,
]);

export const forecastWaitingRunSchema = z.object({ routine: routineNameSchema, start: z.string() });

export const routineForecastSchema = z.object({
  routine: routineNameSchema,
  ratio: z.number(),
  runs: z.number(),
});

export const planEstimateSchema = z.object({
  plannedRatio: z.number(),
  plannedRuns: z.number(),
  // Planned runs of routines that have no past run with a cost, left out of the estimate.
  unestimatedRuns: z.number(),
  runsOutAt: z.string().nullable(),
  // The first ones, while the count covers them all.
  waitingRuns: z.array(forecastWaitingRunSchema),
  waitingRunCount: z.number(),
  routines: z.array(routineForecastSchema),
});

export const planForecastSchema = z.object({
  account: accountNameSchema.nullable(),
  usedRatio: z.number(),
  resetsAt: z.string(),
  // null until this week's runs used enough of the limit to tell what a run costs.
  estimate: planEstimateSchema.nullable(),
});
