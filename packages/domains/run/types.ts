import type { z } from 'zod';

import type { RoutineName } from '../routine/ids';
import type { Transcript } from '../transcript/types';
import type {
  blockedActionSchema,
  changedFileSchema,
  queuedRunSchema,
  queueEntrySchema,
  runMessageSchema,
  runKeySchema,
  runMetricsSchema,
  runRecordSchema,
  runsCursorKeySchema,
  runsCursorSchema,
  runsPageSchema,
  runStatusSchema,
  runTriggerSchema,
  runWorktreeSchema,
  tokenCountsSchema,
  tokenDaySchema,
  tokenUsageSchema,
  usageLimitWaitActionSchema,
  worktreeChangesSchema,
} from './schemas';

export type BlockedAction = z.infer<typeof blockedActionSchema>;
export type QueuedRun = z.infer<typeof queuedRunSchema>;
export type QueueEntry = z.infer<typeof queueEntrySchema>;
export type RunStatus = z.infer<typeof runStatusSchema>;
export type RunTrigger = z.infer<typeof runTriggerSchema>;
export type RunMessage = z.infer<typeof runMessageSchema>;
export type RunMetrics = z.infer<typeof runMetricsSchema>;
export type RunRecord = z.infer<typeof runRecordSchema>;
export type RunKey = z.infer<typeof runKeySchema>;
export type RunsCursor = z.infer<typeof runsCursorSchema>;
export type RunsCursorKey = z.infer<typeof runsCursorKeySchema>;
export type RunsPage = z.infer<typeof runsPageSchema>;
export type TokenCounts = z.infer<typeof tokenCountsSchema>;
export type TokenDay = z.infer<typeof tokenDaySchema>;
export type TokenUsage = z.infer<typeof tokenUsageSchema>;
export type UsageLimitWaitAction = z.infer<typeof usageLimitWaitActionSchema>;
export type ChangedFile = z.infer<typeof changedFileSchema>;
export type WorktreeChanges = z.infer<typeof worktreeChangesSchema>;
export type RunWorktree = z.infer<typeof runWorktreeSchema>;

export type RunOutcome = 'needs_look' | 'findings' | 'quiet';

export interface RunsPageQuery {
  routine: RoutineName | null;
  status: RunStatus | null;
  cursor: RunsCursorKey | null;
  search: string | null;
  flowRun: RunKey | null;
}

export interface WorktreeBaseStep {
  verb: 'push' | 'commit';
  // null when the worktree started from a commit that no branch named.
  branch: string | null;
}

export interface RunWithTranscript {
  run: RunRecord;
  transcript: Transcript;
}
