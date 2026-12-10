import { match } from 'ts-pattern';

import type { RunId } from 'domains/run/ids';
import type { WebhookCallSource } from 'domains/webhook/types';

import type { Routine } from '../routine/types';
import { checkIsRunning } from '../run/launcher';
import { createUniqueRunId } from '../run/unique-run-id';
import { decideWebhook } from './gate';
import type { WebhookRequest } from './gate';
import { countQueuedWebhooks, enqueueWebhook } from './queue';
import { getQueuedWebhookRunId, startWebhook } from './start';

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

export function startOrQueueRun(
  routine: Routine,
  payload: string,
  conversation: string | null,
  source: WebhookCallSource,
): WebhookOutcome {
  if (!routine.enabled) return { outcome: 'disabled' };
  const webhook = { runId: createUniqueRunId(routine.name), payload, conversation, source };
  if (checkIsRunning(routine.name) || countQueuedWebhooks(routine.name) > 0) {
    const runId = getQueuedWebhookRunId(routine.name, webhook);
    return enqueueWebhook(routine.name, webhook)
      ? { outcome: 'queued', runId }
      : { outcome: 'queue_full' };
  }
  const runId = startWebhook(routine.name, webhook);
  return { outcome: runId === webhook.runId ? 'started' : 'continued', runId };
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
