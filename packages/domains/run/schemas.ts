import { z } from 'zod';

import { accountNameSchema, sessionIdSchema } from '../agent/ids';
import { agentNameSchema } from '../agent/schemas';
import { routineNameSchema } from '../routine/ids';
import { messageTimingSchema, runRetrySchema, usageLimitWaitSchema } from '../transcript/schemas';
import { runIdSchema } from './ids';

export const runStatusSchema = z.enum([
  'running',
  'waiting',
  'retrying',
  'succeeded',
  'failed',
  'timed_out',
  'aborted',
]);

export const tokenCountsSchema = z.object({
  input: z.number(),
  output: z.number(),
  cacheWrite: z.number(),
  cacheRead: z.number(),
});

// An action the agent wanted to take but nobody was there to approve, with the rules that allow it.
export const blockedActionSchema = z.object({
  tool: z.string(),
  preview: z.string(),
  rules: z.array(z.string()),
});

export const runTriggerSchema = z.enum([
  'schedule',
  'manual',
  'catch_up',
  'webhook',
  'poll',
  'chain',
]);

export const runKeySchema = z.object({ routine: routineNameSchema, id: runIdSchema });

// A run that waits for its routine to be free or for a slot: a webhook, a polled item, a scheduled
// time or a run of a start that makes several.
export const queuedRunSchema = z.object({
  routine: routineNameSchema,
  id: runIdSchema,
  trigger: runTriggerSchema,
  scheduledFor: z.string().nullable(),
  // How many runs of the routine may work at once while this one waits.
  maxParallel: z.number(),
  queuedAt: z.string(),
  startedAfter: runKeySchema.nullable().default(null),
  flowRun: runKeySchema.nullable().default(null),
  // The key of the conversation that a webhook or polled item continues.
  conversation: z.string().nullable(),
});

export const queuedRunsFileSchema = z.object({ runs: z.array(queuedRunSchema) });

// A queued run as clients see it, with the start of the body or item it waits with.
export const queueEntrySchema = queuedRunSchema.extend({
  bytes: z.number().nullable(),
  preview: z.string().nullable(),
});

// removed: the folder is gone and the branch stays. discarded: nothing changed, so both are gone.
const worktreeStateSchema = z.enum(['present', 'removed', 'discarded']);

export const changedFileSchema = z.object({
  path: z.string(),
  // null for a binary file and for a new file that is not committed.
  added: z.number().nullable(),
  removed: z.number().nullable(),
});

export const worktreeChangesSchema = z.object({
  // The first files by path, while the counts cover them all.
  files: z.array(changedFileSchema),
  fileCount: z.number(),
  added: z.number(),
  removed: z.number(),
  commits: z.number(),
  uncommitted: z.number(),
});

export const runWorktreeSchema = z.object({
  branch: z.string(),
  path: z.string(),
  // Where the agent starts: the folder of the routine's cwd inside the worktree.
  cwd: z.string(),
  checkout: z.string(),
  base: z.string(),
  baseCommit: z.string(),
  changes: worktreeChangesSchema.nullable(),
  state: worktreeStateSchema,
});

export const runMetricsSchema = z.record(z.string(), z.number());

export const runRecordSchema = z.object({
  id: runIdSchema,
  routine: routineNameSchema,
  agent: agentNameSchema,
  // The login the run works on, null for the primary one, which older records ran on.
  account: accountNameSchema.nullable().default(null),
  trigger: runTriggerSchema,
  scheduledFor: z.string().nullable(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  status: runStatusSchema,
  pid: z.number().nullable(),
  exitCode: z.number().nullable(),
  sessionId: sessionIdSchema.nullable(),
  resumeCommand: z.string().nullable(),
  model: z.string().nullable(),
  costUsd: z.number().nullable(),
  numTurns: z.number().nullable(),
  durationMs: z.number().nullable(),
  resultText: z.string().nullable(),
  error: z.string().nullable(),
  logFile: z.string(),
  // Records written before runs could be continued have no replyPid.
  replyPid: z.number().nullable().default(null),
  // Records written before webhooks could continue runs have no conversation.
  conversation: z.string().nullable().default(null),
  // Set while the run waits for a usage limit to reset. Older records have none.
  usageLimit: usageLimitWaitSchema.nullable().default(null),
  // Set from the first retry after an error. Older records have none.
  retry: runRetrySchema.nullable().default(null),
  // Records written before runs saved their tokens have none.
  tokens: tokenCountsSchema.nullable().default(null),
  // Records written before runs saved what was blocked have none.
  blockedActions: z.array(blockedActionSchema).default([]),
  // When a reply last sent the routine's memory notes to the session. Until then, it has none.
  memorySentAt: z.string().nullable().default(null),
  // Records written before runs could have a worktree have none.
  worktree: runWorktreeSchema.nullable().default(null),
  metrics: runMetricsSchema.nullable().default(null),
  startedAfter: runKeySchema.nullable().default(null),
  flowRun: runKeySchema.nullable().default(null),
});

export const tokenDaySchema = z.object({ date: z.string(), total: z.number() });

export const tokenUsageSchema = z.object({
  runs: z.number(),
  counts: tokenCountsSchema,
  days: z.array(tokenDaySchema),
  share: z.number(),
});

export const runMessageSchema = z.object({
  text: z.string().trim().min(1),
  // Only a message to an active run has a choice. A finished run continues its session at once.
  timing: messageTimingSchema.default('while_working'),
});

export const usageLimitWaitActionSchema = z.enum(['continue', 'stop']);

export const runsCursorSchema = z.string().brand<'RunsCursor'>();

export const runsCursorKeySchema = z.object({
  startedAt: z.string(),
  routine: routineNameSchema,
  id: runIdSchema,
});

export const runsPageSchema = z.object({
  runs: z.array(runRecordSchema),
  nextCursor: runsCursorSchema.nullable(),
  total: z.number(),
});
