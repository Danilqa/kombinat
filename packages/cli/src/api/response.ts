import type { IncomingHttpHeaders } from 'node:http';

import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { getUnknownRoutineError } from 'domains/routine/utils';
import { RUN_NOT_FOUND_ERROR } from 'domains/run/constants';
import type { RunRecord } from 'domains/run/types';
import type { ApiError } from 'utils/response';
import type { RouteHandlers, RouteTable } from 'utils/route';

import { loadRoutines } from '../domains/routine/storage';
import type { Routine } from '../domains/routine/types';
import { readRunRecord } from '../domains/run/storage';

export interface ApiResponse {
  status: number;
  body: unknown;
}

interface RequestContent {
  body: Buffer;
  headers: IncomingHttpHeaders;
}

export interface ApiContext {
  url: URL;
  startedAt: Date;
  request: RequestContent;
  log: (line: string) => void;
}

export type ApiHandlers<Routes extends RouteTable<Routes>> = RouteHandlers<
  Routes,
  ApiContext,
  ApiResponse | Promise<ApiResponse>
>;

export const ok = (body: unknown): ApiResponse => ({ status: 200, body });
export const fail = (status: number, error: string): ApiResponse => ({ status, body: { error } });
export const failWith = ({ status, error }: ApiError): ApiResponse => fail(status, error);

export function withRoutine<T extends ApiResponse | Promise<ApiResponse>>(
  name: RoutineName,
  respond: (routine: Routine) => T,
): T | ApiResponse {
  const routine = loadRoutines().find(candidate => candidate.name === name);
  return routine === undefined ? failWith(getUnknownRoutineError(name)) : respond(routine);
}

export function withRun<T extends ApiResponse | Promise<ApiResponse>>(
  routine: RoutineName,
  id: RunId,
  respond: (record: RunRecord) => T,
): T | ApiResponse {
  const record = readRunRecord(routine, id);
  return record === null ? failWith(RUN_NOT_FOUND_ERROR) : respond(record);
}
