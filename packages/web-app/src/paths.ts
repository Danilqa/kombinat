import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import type { RunKey } from 'domains/run/types';
import type { RoutineTemplateId } from 'domains/template/ids';

export const HOME_PATH = '/';
export const ROUTINES_PATH = '/routines';
export const ROUTINE_PATH = '/routines/:name';
export const ROUTINE_PATH_PREFIX = '/routines/';
export const CHANGE_PROMPT_PATH = '/routines/:name/run';
// Not under /routines, where a routine named templates would hide the page.
export const TEMPLATES_PATH = '/templates';
export const TEMPLATE_PATH = '/templates/:id';
export const FLOWS_PATH = '/flows';
export const FLOW_PATH = '/flows/:flow';
export const FLOW_RUN_PATH = '/flows/:flow/runs/:routine/:id';
export const CALENDAR_PATH = '/calendar';
export const RUNS_PATH = '/runs';
export const NEW_RUN_PATH = '/runs/new';
export const INBOX_PATH = '/inbox';
export const INSIGHTS_PATH = '/insights';
export const RUN_PATH = '/runs/:routine/:id';

export function getGroupPath(group: string): string {
  return `${ROUTINES_PATH}?group=${encodeURIComponent(group)}`;
}

export function getRoutinePath(name: RoutineName): string {
  return `${ROUTINE_PATH_PREFIX}${encodeURIComponent(name)}`;
}

export function getRoutineQueuePath(name: RoutineName): string {
  return `${getRoutinePath(name)}?tab=queue`;
}

export function getChangePromptPath(name: RoutineName): string {
  return `${getRoutinePath(name)}/run`;
}

export function getRunPath(routine: RoutineName, id: RunId): string {
  return `/runs/${encodeURIComponent(routine)}/${encodeURIComponent(id)}`;
}

export function getFlowPath(start: RoutineName): string {
  return `${FLOWS_PATH}/${encodeURIComponent(start)}`;
}

export function getFlowRunPath(start: RoutineName, { routine, id }: RunKey): string {
  return `${getFlowPath(start)}/runs/${encodeURIComponent(routine)}/${encodeURIComponent(id)}`;
}

export function getTemplatePath(id: RoutineTemplateId): string {
  return `${TEMPLATES_PATH}/${encodeURIComponent(id)}`;
}
