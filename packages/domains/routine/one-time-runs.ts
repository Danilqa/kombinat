import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import type { OneTimeRun } from '../scheduler/types';
import {
  addOneTimeRun,
  checkHasOneTimeRun,
  getOneTimeRunError,
  removeOneTimeRun,
} from '../scheduler/utils';
import type { RoutineName } from './ids';
import { ROUTINE_ROUTES } from './routes';
import { getDisabledRoutineError } from './utils';

export interface OneTimeRunFacts {
  routine: RoutineName;
  isEnabled: boolean;
  oneTimeRuns: OneTimeRun[];
  now: Date;
}

export interface OneTimeRunsChange {
  oneTimeRuns: OneTimeRun[];
}

const ONE_TIME_RUN_BODY_ERROR = toApiError(400, 'The body must be JSON with an ISO time in at');

function parseOneTimeRun(body: string, routine: RoutineName): OneTimeRun | null {
  const request = ROUTINE_ROUTES.scheduleOneTimeRun.body.safeParse(parseJson(body));
  if (!request.success) return null;
  return { routine, at: new Date(request.data.at).toISOString() };
}

export function decideScheduleOneTimeRun(
  body: string,
  facts: OneTimeRunFacts,
): ApiError | OneTimeRunsChange {
  const oneTimeRun = parseOneTimeRun(body, facts.routine);
  if (oneTimeRun === null) return ONE_TIME_RUN_BODY_ERROR;
  if (!facts.isEnabled) return getDisabledRoutineError(facts.routine);
  const error = getOneTimeRunError(facts.oneTimeRuns, oneTimeRun, facts.now);
  if (error !== null) return toApiError(400, error);
  return { oneTimeRuns: addOneTimeRun(facts.oneTimeRuns, oneTimeRun) };
}

export function decideCancelOneTimeRun(
  body: string,
  facts: Pick<OneTimeRunFacts, 'routine' | 'oneTimeRuns'>,
): ApiError | OneTimeRunsChange {
  const oneTimeRun = parseOneTimeRun(body, facts.routine);
  if (oneTimeRun === null) return ONE_TIME_RUN_BODY_ERROR;
  if (!checkHasOneTimeRun(facts.oneTimeRuns, oneTimeRun)) {
    return toApiError(
      404,
      `${facts.routine} has no run scheduled at that time, it may have started already`,
    );
  }
  return { oneTimeRuns: removeOneTimeRun(facts.oneTimeRuns, oneTimeRun) };
}
