import { match } from 'ts-pattern';

import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { checkCanContinueRun } from 'domains/run/messages';
import { checkIsRunActive } from 'domains/run/status';
import type { QueuedRun, RunRecord } from 'domains/run/types';

import { takePayload } from '../run/payload';
import { findStartingConversationRun, startDetachedReply, startDetachedRun } from '../run/launcher';
import { listRoutineQueuedRuns } from '../run/queued-runs';
import { listRuns } from '../run/storage';

type WebhookRun = Pick<QueuedRun, 'id' | 'trigger' | 'conversation'>;

function findNewestConversationRun(routine: RoutineName, conversation: string): RunRecord | null {
  return listRuns(routine).find(candidate => candidate.conversation === conversation) ?? null;
}

function findConversationRun(routine: RoutineName, conversation: string): RunRecord | null {
  const run = findNewestConversationRun(routine, conversation);
  return run !== null && checkCanContinueRun(run) ? run : null;
}

// A run still at work may not have reported its session yet, so it counts as the conversation's run.
export function getQueuedWebhookRunId(routine: RoutineName, webhook: WebhookRun): RunId {
  const { conversation } = webhook;
  if (conversation === null) return webhook.id;
  const run = findNewestConversationRun(routine, conversation);
  if (run !== null && (checkIsRunActive(run) || checkCanContinueRun(run))) return run.id;
  return (
    findStartingConversationRun(routine, conversation) ??
    listRoutineQueuedRuns(routine).find(queued => queued.conversation === conversation)?.id ??
    webhook.id
  );
}

// Its payload is in the run's payload file, which a new run reads and a reply takes as its message.
export function startWebhook(routine: RoutineName, webhook: WebhookRun): RunId {
  const run =
    webhook.conversation === null ? null : findConversationRun(routine, webhook.conversation);
  const origin = match(webhook.trigger)
    .with('poll', () => 'poll' as const)
    .otherwise(() => 'webhook' as const);
  if (run !== null) {
    startDetachedReply(run, { text: takePayload(routine, webhook.id) ?? '', source: origin });
    return run.id;
  }
  startDetachedRun(routine, {
    trigger: origin,
    runId: webhook.id,
    conversation: webhook.conversation,
  });
  return webhook.id;
}
