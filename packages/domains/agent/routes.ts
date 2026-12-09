import { defineRoute } from 'utils/route';

import { agentOptionsSchema } from './schemas';

export const AGENT_ROUTES = {
  getAgents: defineRoute({
    method: 'GET',
    path: '/api/agents',
    body: null,
    response: agentOptionsSchema,
  }),
};
