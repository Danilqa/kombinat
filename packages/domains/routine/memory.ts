import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import { MEMORY_MAX_LENGTH } from './constants';
import type { RoutineName } from './ids';
import { ROUTINE_ROUTES } from './routes';

export interface MemoryFacts {
  routine: RoutineName;
  hasMemory: boolean;
}

export interface MemoryNotes {
  text: string;
}

export function decideSaveMemory(body: string, facts: MemoryFacts): ApiError | MemoryNotes {
  if (!facts.hasMemory) {
    return toApiError(
      409,
      `${facts.routine} has no memory. It needs agent claude or codex and memory: true`,
    );
  }
  const request = ROUTINE_ROUTES.saveRoutineMemory.body.safeParse(parseJson(body));
  if (!request.success) {
    return toApiError(
      400,
      `The body must be JSON with notes of at most ${MEMORY_MAX_LENGTH} characters in text`,
    );
  }
  return { text: request.data.text };
}
