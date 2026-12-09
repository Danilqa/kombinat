import { defineRoute } from 'utils/route';

import { insightsSchema } from './schemas';

export const INSIGHTS_ROUTES = {
  getInsights: defineRoute({
    method: 'GET',
    path: '/api/insights',
    body: null,
    response: insightsSchema,
  }),
};
