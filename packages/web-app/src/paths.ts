import type { RoutineName, RoutineTemplateId } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';

export const ROUTINES_PATH = '/';
export const ROUTINE_PATH = '/routines/:name';
export const ROUTINE_RUN_PATH = '/routines/:name/run';
// Not under /routines, where a routine named templates would hide the page.
export const TEMPLATES_PATH = '/templates';
export const TEMPLATE_PATH = '/templates/:id';
export const CALENDAR_PATH = '/calendar';
export const RUNS_PATH = '/runs';
export const NEW_RUN_PATH = '/runs/new';
export const INBOX_PATH = '/inbox';
export const INSIGHTS_PATH = '/insights';
export const RUN_PATH = '/runs/:routine/:id';

// The Routines page with only the routines of the group.
export function getGroupPath(group: string): string {
  return `${ROUTINES_PATH}?group=${encodeURIComponent(group)}`;
}

export function getRoutinePath(name: RoutineName): string {
  return `/routines/${encodeURIComponent(name)}`;
}

export function getRoutineRunPath(name: RoutineName): string {
  return `${getRoutinePath(name)}/run`;
}

export function getRunPath(routine: RoutineName, id: RunId): string {
  return `/runs/${encodeURIComponent(routine)}/${encodeURIComponent(id)}`;
}

export function getTemplatePath(id: RoutineTemplateId): string {
  return `${TEMPLATES_PATH}/${encodeURIComponent(id)}`;
}
