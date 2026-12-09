import { runIdSchema } from 'domains/run/ids';
import type { WebhookCallSource } from 'domains/webhook/types';

import type { WebhookRun } from './queue';

export function makeWebhook(
  runId: string,
  payload: string,
  conversation: string | null = null,
  source: WebhookCallSource = 'request',
): WebhookRun {
  return { runId: runIdSchema.parse(runId), payload, conversation, source };
}
