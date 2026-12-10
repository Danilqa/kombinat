import { defineRoute, defineStreamRoute } from 'utils/route';

import { daemonStatusSchema } from './schemas';

export const DAEMON_ROUTES = {
  getDaemonStatus: defineRoute({
    method: 'GET',
    path: '/api/status',
    body: null,
    response: daemonStatusSchema,
  }),
};

export const DAEMON_STREAM_ROUTES = {
  watchDaemonChanges: defineStreamRoute({ method: 'GET', path: '/api/events' }),
};
