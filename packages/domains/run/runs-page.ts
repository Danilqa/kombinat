import type { ApiError } from 'utils/response';
import { checkMatchesSearch, getSearchExcerpt } from 'utils/search';

import { routineNameSchema } from '../routine/ids';
import type { RoutineName } from '../routine/ids';
import {
  RUNS_CURSOR_ERROR,
  RUNS_FLOW_RUN_ERROR,
  RUNS_PAGE_SIZE,
  RUNS_STATUS_ERROR,
} from './constants';
import { checkIsSameRun, parseRunKey, toFlowRunKey } from './run-key';
import { runStatusSchema, runsCursorKeySchema, runsCursorSchema } from './schemas';
import { getRunStatusLabel, getTriggerLabel } from './status';
import type {
  RunKey,
  RunRecord,
  RunsCursor,
  RunsCursorKey,
  RunsPage,
  RunsPageQuery,
  RunStatus,
} from './types';

function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function compareRunsByNewest(a: RunsCursorKey, b: RunsCursorKey): number {
  return (
    compareText(b.startedAt, a.startedAt) ||
    compareText(b.routine, a.routine) ||
    compareText(b.id, a.id)
  );
}

export function encodeRunsCursor({ startedAt, routine, id }: RunsCursorKey): RunsCursor {
  return runsCursorSchema.parse(JSON.stringify({ startedAt, routine, id }));
}

export function decodeRunsCursor(cursor: string): RunsCursorKey | null {
  try {
    const key = runsCursorKeySchema.safeParse(JSON.parse(cursor));
    return key.success ? key.data : null;
  } catch {
    return null;
  }
}

function parseSearchParam(params: URLSearchParams): string | null {
  const search = params.get('q')?.trim() ?? '';
  return search === '' ? null : search;
}

function parseRoutineParam(routine: string | null): RoutineName | null {
  return routine === null ? null : routineNameSchema.parse(routine);
}

function decodeCursorParam(cursor: string | null): RunsCursorKey | null {
  return cursor === null ? null : decodeRunsCursor(cursor);
}

function parseFlowRunParam(flowRun: string | null): RunKey | null {
  return flowRun === null ? null : parseRunKey(flowRun);
}

export function parseRunsPageQuery(params: URLSearchParams): RunsPageQuery | ApiError {
  const routine = params.get('routine');
  const cursor = params.get('cursor');
  const flowRun = params.get('flowRun');
  const status = params.get('status');
  const parsedStatus = runStatusSchema.safeParse(status);
  if (status !== null && !parsedStatus.success) return RUNS_STATUS_ERROR;
  const search = parseSearchParam(params);
  const cursorKey = decodeCursorParam(cursor);
  if (cursor !== null && cursorKey === null) return RUNS_CURSOR_ERROR;
  const flowRunKey = parseFlowRunParam(flowRun);
  if (flowRun !== null && flowRunKey === null) return RUNS_FLOW_RUN_ERROR;
  return {
    routine: parseRoutineParam(routine),
    status: parsedStatus.success ? parsedStatus.data : null,
    cursor: cursorKey,
    search,
    flowRun: flowRunKey,
  };
}

export function getRunSearchExcerpt(
  run: Pick<RunRecord, 'resultText' | 'error'>,
  search: string,
): string | null {
  if (search === '') return null;
  return (
    getSearchExcerpt(run.resultText ?? '', search) ?? getSearchExcerpt(run.error ?? '', search)
  );
}

function filterFlowRunRuns(runs: RunRecord[], flowRun: RunKey | null): RunRecord[] {
  if (flowRun === null) return runs;
  return runs.filter(run => checkIsSameRun(toFlowRunKey(run), flowRun));
}

function filterStatusRuns(runs: RunRecord[], status: RunStatus | null): RunRecord[] {
  if (status === null) return runs;
  return runs.filter(run => run.status === status);
}

export function filterRuns(
  runs: RunRecord[],
  { search, flowRun, status }: Pick<RunsPageQuery, 'search' | 'flowRun' | 'status'>,
): RunRecord[] {
  const flowRunRuns = filterStatusRuns(filterFlowRunRuns(runs, flowRun), status);
  if (search === null) return flowRunRuns;
  return flowRunRuns.filter(run =>
    checkMatchesSearch(search, [
      run.routine,
      run.id,
      getRunStatusLabel(run.status),
      getTriggerLabel(run.trigger),
      run.agent,
      run.model,
      run.resultText,
      run.error,
    ]),
  );
}

export function paginateRuns(
  newestFirstRuns: RunRecord[],
  cursor: RunsCursorKey | null,
  pageSize = RUNS_PAGE_SIZE,
): RunsPage {
  const start =
    cursor === null ? 0 : newestFirstRuns.findIndex(run => compareRunsByNewest(run, cursor) > 0);
  const page = start === -1 ? [] : newestFirstRuns.slice(start, start + pageSize);
  const last = page.at(-1);
  const hasMore = start !== -1 && start + pageSize < newestFirstRuns.length;
  return {
    runs: page,
    nextCursor: hasMore && last !== undefined ? encodeRunsCursor(last) : null,
    total: newestFirstRuns.length,
  };
}
