import type { z } from 'zod';

import type {
  agentNameSchema,
  agentOptionSchema,
  planLimitsSchema,
  planUsageSchema,
  usageLimitKindSchema,
  usageLimitSchema,
} from './schemas';

export type AgentName = z.infer<typeof agentNameSchema>;
export type AgentOption = z.infer<typeof agentOptionSchema>;
export type UsageLimitKind = z.infer<typeof usageLimitKindSchema>;
export type UsageLimit = z.infer<typeof usageLimitSchema>;
export type PlanLimits = z.infer<typeof planLimitsSchema>;
export type PlanUsage = z.infer<typeof planUsageSchema>;

export interface CurrentUsageLimit extends UsageLimit {
  label: string;
}
