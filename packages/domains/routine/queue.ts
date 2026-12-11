import { toApiError, type ApiError } from 'utils/response';

import type { RunId } from '../run/ids';
import { checkIsWebhookTrigger } from '../run/status';
import type { QueuedRun } from '../run/types';
import type { RoutineName } from './ids';

export interface CancelQueuedRunFacts {
  routine: RoutineName;
  queuedRuns: QueuedRun[];
}

export function decideCancelQueuedRun(
  id: RunId,
  { routine, queuedRuns }: CancelQueuedRunFacts,
): ApiError | QueuedRun {
  const queued = queuedRuns.find(run => run.routine === routine && run.id === id);
  return (
    queued ?? toApiError(404, `${routine} has no queued run ${id}, it may have started already`)
  );
}

// A webhook or polled item of a disabled routine waits until the routine is enabled again, and keeps
// no other run of it waiting.
export function checkIsQueuedRunPaused(
  queued: Pick<QueuedRun, 'trigger'>,
  isEnabled: boolean,
): boolean {
  return !isEnabled && checkIsWebhookTrigger(queued.trigger);
}
