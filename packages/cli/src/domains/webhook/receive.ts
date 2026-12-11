import { match } from 'ts-pattern';

import type { RunId } from 'domains/run/ids';
import { checkIsWebhookTrigger } from 'domains/run/status';
import type { WebhookCallSource } from 'domains/webhook/types';

import type { Routine } from '../routine/types';
import { checkIsRunning, toQueuedRun } from '../run/launcher';
import { writePayload } from '../run/payload';
import { listRoutineQueuedRuns, queueRuns } from '../run/queued-runs';
import { createUniqueRunId } from '../run/unique-run-id';
import { decideWebhook } from './gate';
import type { WebhookRequest } from './gate';
import { getQueuedWebhookRunId, startWebhook } from './start';

export const WEBHOOK_QUEUE_LIMIT = 100;

interface NoWebhookOutcome {
  outcome: 'no_webhook';
}

interface StartedOutcome {
  outcome: 'started' | 'continued' | 'queued';
  runId: RunId;
}

interface IgnoredOutcome {
  outcome: 'ignored';
  response: unknown;
}

interface RejectedOutcome {
  outcome: 'rejected';
  reason: string;
}

interface FailedOutcome {
  outcome: 'timed_out' | 'disabled' | 'queue_full';
}

export type WebhookOutcome =
  NoWebhookOutcome | StartedOutcome | IgnoredOutcome | RejectedOutcome | FailedOutcome;

function countQueuedWebhooks(routine: Routine): number {
  return listRoutineQueuedRuns(routine.name).filter(queued => checkIsWebhookTrigger(queued.trigger))
    .length;
}

export function startOrQueueRun(
  routine: Routine,
  payload: string,
  conversation: string | null,
  source: WebhookCallSource,
): WebhookOutcome {
  if (!routine.enabled) return { outcome: 'disabled' };
  const trigger = match(source)
    .with('request', () => 'webhook' as const)
    .with('poll', () => 'poll' as const)
    .exhaustive();
  // One at a time, so a message never works beside the run of its own conversation.
  const webhook = toQueuedRun(
    routine.name,
    createUniqueRunId(routine.name),
    { trigger, conversation },
    1,
  );
  const isRunning = checkIsRunning(routine.name);
  if (isRunning && countQueuedWebhooks(routine) >= WEBHOOK_QUEUE_LIMIT) {
    return { outcome: 'queue_full' };
  }
  if (payload !== '') writePayload(routine.name, webhook.id, payload);
  if (isRunning) {
    const runId = getQueuedWebhookRunId(routine.name, webhook);
    queueRuns([webhook]);
    return { outcome: 'queued', runId };
  }
  const runId = startWebhook(routine.name, webhook);
  return { outcome: runId === webhook.id ? 'started' : 'continued', runId };
}

export async function receiveWebhook(
  routine: Routine,
  request: WebhookRequest,
): Promise<WebhookOutcome> {
  if (!routine.webhook) return { outcome: 'no_webhook' };
  const decision = await decideWebhook(routine, request);
  return match(decision)
    .with({ outcome: 'run' }, ({ payload }) => startOrQueueRun(routine, payload, null, 'request'))
    .with({ outcome: 'continue' }, ({ conversation, message }) =>
      startOrQueueRun(routine, message, conversation, 'request'),
    )
    .with({ outcome: 'ignore' }, ({ response }): WebhookOutcome => ({
      outcome: 'ignored',
      response,
    }))
    .with({ outcome: 'reject' }, ({ reason }): WebhookOutcome => ({ outcome: 'rejected', reason }))
    .with({ outcome: 'timeout' }, (): WebhookOutcome => ({ outcome: 'timed_out' }))
    .exhaustive();
}
