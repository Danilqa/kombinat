import type { RoutineName } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';
import type { QueuedRun, RunTrigger } from 'domains/run/types';

export function makeQueuedWebhook(
  routine: RoutineName,
  id: string,
  conversation: string | null = null,
  trigger: RunTrigger = 'webhook',
): QueuedRun {
  return {
    routine,
    id: runIdSchema.parse(id),
    trigger,
    scheduledFor: null,
    maxParallel: 1,
    queuedAt: '2026-11-09T12:00:00Z',
    startedAfter: null,
    flowRun: null,
    conversation,
  };
}
