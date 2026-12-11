import { z } from 'zod';

import { defineRoute } from 'utils/route';
import { okSchema } from 'utils/response';

import {
  addedRoutineSchema,
  addRoutineRequestSchema,
  memoryRequestSchema,
  oneTimeRunRequestSchema,
  routineDetailSchema,
  routineSummarySchema,
  startedRunSchema,
  startRunRequestSchema,
} from './schemas';

export const ROUTINE_ROUTES = {
  getRoutines: defineRoute({
    method: 'GET',
    path: '/api/routines',
    body: null,
    response: z.array(routineSummarySchema),
  }),
  addRoutine: defineRoute({
    method: 'POST',
    path: '/api/routines',
    body: addRoutineRequestSchema,
    response: addedRoutineSchema,
  }),
  getRoutine: defineRoute({
    method: 'GET',
    path: '/api/routines/:name',
    body: null,
    response: routineDetailSchema,
  }),
  startRoutineRun: defineRoute({
    method: 'POST',
    path: '/api/routines/:name/run',
    body: startRunRequestSchema,
    response: startedRunSchema,
  }),
  cancelQueuedRuns: defineRoute({
    method: 'POST',
    path: '/api/routines/:name/queued-runs/cancel',
    body: null,
    response: okSchema,
  }),
  cancelQueuedRun: defineRoute({
    method: 'POST',
    path: '/api/routines/:name/queued-runs/:id/cancel',
    body: null,
    response: okSchema,
  }),
  scheduleOneTimeRun: defineRoute({
    method: 'POST',
    path: '/api/routines/:name/one-time-runs',
    body: oneTimeRunRequestSchema,
    response: okSchema,
  }),
  cancelOneTimeRun: defineRoute({
    method: 'POST',
    path: '/api/routines/:name/one-time-runs/cancel',
    body: oneTimeRunRequestSchema,
    response: okSchema,
  }),
  saveRoutineMemory: defineRoute({
    method: 'PUT',
    path: '/api/routines/:name/memory',
    body: memoryRequestSchema,
    response: okSchema,
  }),
  receiveWebhook: defineRoute({
    method: 'POST',
    path: '/api/routines/:name/webhook',
    body: null,
    response: z.unknown(),
  }),
};
