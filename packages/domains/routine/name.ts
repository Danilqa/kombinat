import { ROUTINE_NAME_PATTERN } from './constants';
import type { RoutineSummary } from './types';

type NamedRoutine = Pick<RoutineSummary, 'name'>;

export function getFreeRoutineName(base: string, routines: NamedRoutine[]): string {
  const taken = new Set<string>(routines.map(routine => routine.name));
  if (!taken.has(base)) return base;
  let count = 2;
  while (taken.has(`${base}-${count}`)) count += 1;
  return `${base}-${count}`;
}

export function getRoutineNameError(name: string, routines: NamedRoutine[]): string | null {
  if (name === '') return 'Enter a name for the routine';
  if (!ROUTINE_NAME_PATTERN.test(name)) {
    return 'Use lowercase letters, numbers and dashes, such as my-routine';
  }
  if (routines.some(routine => routine.name === name)) {
    return 'A routine with this name exists. Choose another name';
  }
  return null;
}
