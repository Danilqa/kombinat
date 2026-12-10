import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import { checkIsRunActive } from '../run/status';
import type { RunRecord } from '../run/types';
import { INBOX_ROUTES } from './routes';
import type { InboxRunKey, InboxState } from './types';

function getRunEndTime(run: Pick<RunRecord, 'startedAt' | 'endedAt'>): number {
  return Date.parse(run.endedAt ?? run.startedAt);
}

export const toReadKey = ({ routine, id }: InboxRunKey) => `${routine}/${id}`;

export function toInboxRunKey({ routine, id }: InboxRunKey): InboxRunKey {
  return { routine, id };
}

export function listUnreadRuns(runs: RunRecord[], state: InboxState): RunRecord[] {
  const since = Date.parse(state.since);
  const readKeys = new Set(state.readRuns.map(toReadKey));
  return runs
    .filter(
      run => !checkIsRunActive(run) && getRunEndTime(run) > since && !readKeys.has(toReadKey(run)),
    )
    .sort((a, b) => getRunEndTime(b) - getRunEndTime(a));
}

// Keeps only the keys that still mark a run read, so the file shrinks as runs are deleted.
export function addReadRuns(state: InboxState, keys: InboxRunKey[], runs: RunRecord[]): InboxState {
  const since = Date.parse(state.since);
  const readKeys = new Set([...state.readRuns, ...keys].map(toReadKey));
  return {
    since: state.since,
    readRuns: runs
      .filter(run => getRunEndTime(run) > since && readKeys.has(toReadKey(run)))
      .map(toInboxRunKey),
  };
}

export interface RunsToMarkRead {
  runs: InboxRunKey[];
}

export function decideMarkRunsRead(body: string): ApiError | RunsToMarkRead {
  const request = INBOX_ROUTES.markRunsRead.body.safeParse(parseJson(body));
  if (!request.success) return toApiError(400, 'The body must list runs with their routine and id');
  return request.data;
}
