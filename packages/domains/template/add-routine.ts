import { parseJson } from 'utils/json';
import { toApiError, type ApiError } from 'utils/response';

import { routineNameSchema, type RoutineName } from '../routine/ids';
import { ROUTINE_ROUTES } from '../routine/routes';
import type { AddRoutineRequest } from '../routine/types';
import { getScheduleValueError } from '../routine/utils';
import { AGENT_KIND_ERROR } from './constants';
import type { RoutineTemplate } from './types';
import { checkCanUseAgent } from './utils';

type RoutineChoices = Omit<AddRoutineRequest, 'template' | 'name'>;

export interface RoutineToAdd {
  template: RoutineTemplate;
  name: RoutineName;
  choices: RoutineChoices;
}

export function decideAddRoutine(
  body: string,
  templates: RoutineTemplate[],
): ApiError | RoutineToAdd {
  const request = ROUTINE_ROUTES.addRoutine.body.safeParse(parseJson(body));
  if (!request.success) {
    return toApiError(
      400,
      'The body must be JSON with a template, a lowercase kebab-case name, a folder, a schedule, an agent, a model or null and a prompt',
    );
  }
  const { template: id, name, ...choices } = request.data;
  const template = templates.find(candidate => candidate.id === id);
  if (template === undefined) return toApiError(404, `Unknown template ${id}`);
  const scheduleError = getScheduleValueError(choices.schedule);
  if (scheduleError !== null) return toApiError(400, scheduleError);
  if (!checkCanUseAgent(template, choices.agent)) return toApiError(400, AGENT_KIND_ERROR);
  return { template, name: routineNameSchema.parse(name), choices };
}
