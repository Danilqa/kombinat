import { defineRoute } from 'utils/route';
import { okSchema } from 'utils/response';

import { inboxSchema, markReadRequestSchema, notifyRequestSchema } from './schemas';

export const INBOX_ROUTES = {
  getInbox: defineRoute({ method: 'GET', path: '/api/inbox', body: null, response: inboxSchema }),
  markRunsRead: defineRoute({
    method: 'POST',
    path: '/api/inbox/read',
    body: markReadRequestSchema,
    response: okSchema,
  }),
  setNotifyLevel: defineRoute({
    method: 'PUT',
    path: '/api/inbox/notify/:name',
    body: notifyRequestSchema,
    response: okSchema,
  }),
};
