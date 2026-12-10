import { defineRoute } from 'utils/route';
import { okSchema } from 'utils/response';

import { transcriptSchema } from '../transcript/schemas';
import { runMessageSchema, runRecordSchema, runsPageSchema } from './schemas';

export const RUN_ROUTES = {
  getRunsPage: defineRoute({
    method: 'GET',
    path: '/api/runs',
    body: null,
    response: runsPageSchema,
  }),
  getRun: defineRoute({
    method: 'GET',
    path: '/api/runs/:routine/:id',
    body: null,
    response: runRecordSchema,
  }),
  getRunTranscript: defineRoute({
    method: 'GET',
    path: '/api/runs/:routine/:id/transcript',
    body: null,
    response: transcriptSchema,
  }),
  sendRunMessage: defineRoute({
    method: 'POST',
    path: '/api/runs/:routine/:id/messages',
    body: runMessageSchema,
    response: okSchema,
  }),
  allowBlockedActions: defineRoute({
    method: 'POST',
    path: '/api/runs/:routine/:id/blocked/allow',
    body: null,
    response: okSchema,
  }),
  sendWaitAction: defineRoute({
    method: 'POST',
    path: '/api/runs/:routine/:id/wait/:action',
    body: null,
    response: okSchema,
  }),
  removeRunWorktree: defineRoute({
    method: 'POST',
    path: '/api/runs/:routine/:id/worktree/remove',
    body: null,
    response: okSchema,
  }),
};
