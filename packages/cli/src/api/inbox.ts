import type { INBOX_ROUTES } from 'domains/inbox/routes';
import {
  changeNotifyLevel,
  decideNotifyLevel,
  keepNotifyLevelsOf,
} from 'domains/inbox/notifications';
import { addReadRuns, decideMarkRunsRead, listUnreadRuns } from 'domains/inbox/unread-runs';
import { routineNameSchema } from 'domains/routine/ids';
import { checkIsApiError } from 'utils/response';

import {
  readInboxState,
  readNotifyLevels,
  writeInboxState,
  writeNotifyLevels,
} from '../domains/inbox/storage';
import { loadRoutines } from '../domains/routine/storage';
import type { Routine } from '../domains/routine/types';
import { listAllRuns } from '../domains/run/storage';
import { failWith, ok, withRoutine } from './response';
import type { ApiHandlers, ApiResponse } from './response';

export function getInbox(): ApiResponse {
  const routines = loadRoutines().map(routine => routine.name);
  return ok({
    runs: listUnreadRuns(listAllRuns(), readInboxState()),
    notify: keepNotifyLevelsOf(readNotifyLevels(), routines),
  });
}

export function markRunsRead(body: Buffer): ApiResponse {
  const request = decideMarkRunsRead(body.toString('utf8'));
  if (checkIsApiError(request)) return failWith(request);
  const state = readInboxState();
  const next = addReadRuns(state, request.runs, listAllRuns());
  if (JSON.stringify(next) !== JSON.stringify(state)) writeInboxState(next);
  return ok({ ok: true });
}

export function setNotifyLevel(routine: Routine, body: Buffer): ApiResponse {
  const request = decideNotifyLevel(body.toString('utf8'));
  if (checkIsApiError(request)) return failWith(request);
  writeNotifyLevels(changeNotifyLevel(readNotifyLevels(), routine.name, request.level));
  return ok({ ok: true });
}

export const INBOX_HANDLERS: ApiHandlers<typeof INBOX_ROUTES> = {
  getInbox: () => getInbox(),
  markRunsRead: (_, context) => markRunsRead(context.request.body),
  setNotifyLevel: ({ name }, context) =>
    withRoutine(routineNameSchema.parse(name), routine =>
      setNotifyLevel(routine, context.request.body),
    ),
};
