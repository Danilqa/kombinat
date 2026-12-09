import { z } from 'zod';

export const agentNameSchema = z.enum(['claude', 'codex', 'command']);

// An agent that takes a prompt, with what this machine has for it. The models are suggestions: the agent may accept others.
export const agentOptionSchema = z.object({
  name: agentNameSchema.exclude(['command']),
  isInstalled: z.boolean(),
  models: z.array(z.string()),
});

export const agentOptionsSchema = z.array(agentOptionSchema);

export const usageLimitKindSchema = z.enum(['session', 'week', 'other']);

export const usageLimitSchema = z.object({ usedRatio: z.number(), resetsAt: z.string() });

export const planLimitsSchema = z.object({
  session: usageLimitSchema.nullable(),
  week: usageLimitSchema.nullable(),
});

export const planUsageSchema = planLimitsSchema.extend({ updatedAt: z.string() });
