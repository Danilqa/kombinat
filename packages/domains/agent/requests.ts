import { requestRoute, type Api } from 'utils/api';

import { AGENT_ROUTES } from './routes';
import type { AgentOption } from './types';

export async function getAgents(api: Api): Promise<AgentOption[]> {
  const route = AGENT_ROUTES.getAgents;
  return requestRoute(api, route, {}).json(route.response);
}
