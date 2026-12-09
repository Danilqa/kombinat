import { checkMatchesSearch } from 'utils/search';

import type { RoutineSummary } from './types';

type SearchedRoutine = Pick<
  RoutineSummary,
  'name' | 'description' | 'agent' | 'model' | 'scheduleHuman' | 'cwd'
>;

export function checkRoutineMatchesSearch(routine: SearchedRoutine, search: string): boolean {
  return checkMatchesSearch(search, [
    routine.name,
    routine.description,
    routine.agent,
    routine.model,
    routine.scheduleHuman,
    routine.cwd,
  ]);
}
