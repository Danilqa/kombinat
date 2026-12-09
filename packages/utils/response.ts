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
