import { z } from 'zod';

export const okSchema = z.object({ ok: z.literal(true) });

export const errorBodySchema = z.object({ error: z.string() });
