import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import { MAX_RUNS } from '../run/constants';
import type { RoutineName } from './ids';
import { ROUTINE_ROUTES } from './routes';

export interface StartRunFacts {
  routine: RoutineName;
  runs: number;
  maxParallel: number;
  checkIsRunning: () => boolean;
}

export interface RunStart {
  runs: number;
  maxParallel: number;
  prompt: string | null;
}

export function decideStartRun(body: string, facts: StartRunFacts): ApiError | RunStart {
  const request =
    body === '' ? null : ROUTINE_ROUTES.startRoutineRun.body.safeParse(parseJson(body));
  if (request?.success === false) {
    return toApiError(
      400,
      `The body must be JSON, with a prompt that isn't blank and runs and maxParallel from 1 to ${MAX_RUNS}`,
    );
  }
  const runs = request?.data.runs ?? facts.runs;
  const maxParallel = request?.data.maxParallel ?? Math.min(facts.maxParallel, runs);
  if (maxParallel > runs)
    return toApiError(400, `maxParallel must be at most runs, which is ${runs}`);
  if (facts.checkIsRunning()) return toApiError(409, `${facts.routine} is already running`);
  return { runs, maxParallel, prompt: request?.data.prompt ?? null };
}
