import { z } from 'zod';

export const routineTemplateIdSchema = z.string().brand<'RoutineTemplateId'>();

export type RoutineTemplateId = z.infer<typeof routineTemplateIdSchema>;
