import { z } from 'zod';

export const okSchema = z.object({ ok: z.literal(true) });

export const errorBodySchema = z.object({ error: z.string() });

export interface ApiError {
  status: number;
  error: string;
}

export function toApiError(status: number, error: string): ApiError {
  return { status, error };
}

export function checkIsApiError(decision: object): decision is ApiError {
  return 'status' in decision && 'error' in decision;
}

export const NOT_FOUND_ERROR = toApiError(404, 'Not found');

export interface ApiResponse {
  status: number;
  body: unknown;
}

export const ok = (body: unknown): ApiResponse => ({ status: 200, body });
export const fail = (status: number, error: string): ApiResponse => ({ status, body: { error } });
export const failWith = ({ status, error }: ApiError): ApiResponse => fail(status, error);
