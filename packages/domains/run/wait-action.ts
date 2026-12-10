import { NOT_FOUND_ERROR, toApiError, type ApiError } from 'utils/response';

import { usageLimitWaitActionSchema } from './schemas';
import { checkIsRunWaiting } from './status';
import type { RunRecord, UsageLimitWaitAction } from './types';

export interface WaitActionFacts {
  run: Pick<RunRecord, 'status'>;
  isRunnerAlive: boolean;
}

export interface WaitActionRequest {
  action: UsageLimitWaitAction;
}

export function decideWaitAction(
  action: string,
  facts: WaitActionFacts,
): ApiError | WaitActionRequest {
  const parsed = usageLimitWaitActionSchema.safeParse(action);
  if (!parsed.success) return NOT_FOUND_ERROR;
  if (!checkIsRunWaiting(facts.run) || !facts.isRunnerAlive) {
    return toApiError(409, 'This run is not waiting for a usage limit or a retry');
  }
  return { action: parsed.data };
}
