import type { z } from 'zod';

import type { RoutineName } from '../routine/ids';
import type {
  oneTimeRunSchema,
  schedulerRoutineStateSchema,
  schedulerStateSchema,
  skipReasonSchema,
  skipSchema,
} from './schemas';

export type SkipReason = z.infer<typeof skipReasonSchema>;
export type Skip = z.infer<typeof skipSchema>;
export type SchedulerState = z.infer<typeof schedulerStateSchema>;
export type SchedulerRoutineState = z.infer<typeof schedulerRoutineStateSchema>;
export type OneTimeRun = z.infer<typeof oneTimeRunSchema>;

export interface RunLaterPreset {
  label: string;
  at: Date;
}

export interface ScheduledRoutine {
  name: RoutineName;
  schedule: string | null;
  enabled: boolean;
}

export interface PlannedStarts {
  scheduled: Date[];
  once: Date[];
}
