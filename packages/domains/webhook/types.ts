import type { z } from 'zod';

import type {
  webhookCallOutcomeSchema,
  webhookCallSchema,
  webhookCallSourceSchema,
} from './schemas';

export type WebhookCallOutcome = z.infer<typeof webhookCallOutcomeSchema>;
export type WebhookCallSource = z.infer<typeof webhookCallSourceSchema>;
export type WebhookCall = z.infer<typeof webhookCallSchema>;
