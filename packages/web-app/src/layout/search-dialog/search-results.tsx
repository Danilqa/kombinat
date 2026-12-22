import { useLayoutEffect } from 'react';
import { Command } from 'design-system';
import { checkRoutineMatchesSearch } from 'domains/routine/search';
import type { RoutineSummary } from 'domains/routine/types';
import type { RunRecord } from 'domains/run/types';
import { checkMatchesSearch } from 'utils/search';
import { RoutineCommandItem, RunNowCommandItem } from '@web-app/domains/routine/components';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { navItems } from '../nav-items';
import { toPageValue, toRoutineValue, toRunNowValue, toRunValue } from './command-values';
import { PagesGroup } from './pages-group';
import { RunsGroup } from './runs-group';
import { SearchStatus } from './search-status';

const RECENT_RUNS_COUNT = 5;
const FOUND_RUNS_COUNT = 20;

export interface SearchResultsBase {
  search: string;
  startError: Error | null;
  onOpen: (path: string) => void;
  onStartError: (error: Error | null) => void;
  onFirstValueChange: (value: string) => void;
}

interface SearchResultsProps extends SearchResultsBase {
  routines: RoutineSummary[];
  runs: RunRecord[];
  runsSearch: string;
  isLoadingRuns: boolean;
  error: Error | null;
}

export function SearchResults({
  search,
  startError,
  onOpen,
  onStartError,
  onFirstValueChange,
  routines,
  runs,
  runsSearch,
  isLoadingRuns,
  error,
}: SearchResultsProps) {
  const isSearching = search !== '';
  const foundRoutines = routines.filter(routine => checkRoutineMatchesSearch(routine, search));
  const runNowRoutines = isSearching
    ? routines.filter(routine => checkMatchesSearch(search, ['Run now', routine.name]))
    : [];
  const foundRuns = runs.slice(0, isSearching ? FOUND_RUNS_COUNT : RECENT_RUNS_COUNT);
  const pages = navItems.filter(item => checkMatchesSearch(search, [item.label]));
  const routineAndRunValues = isSearching
    ? [...foundRoutines.map(toRoutineValue), ...foundRuns.map(toRunValue)]
    : [...foundRuns.map(toRunValue), ...foundRoutines.map(toRoutineValue)];
  const firstValue =
    [...routineAndRunValues, ...runNowRoutines.map(toRunNowValue), ...pages.map(toPageValue)][0] ??
    '';
  useLayoutEffect(() => onFirstValueChange(firstValue), [firstValue, onFirstValueChange]);

  return (
    <>
      <SearchStatus
        search={search}
        error={error}
        startError={startError}
        isLoadingRuns={isLoadingRuns}
        hasFoundRuns={foundRuns.length > 0}
      />
      <Command.List>
        {!isSearching && (
          <RunsGroup
            runs={foundRuns}
            heading="Recent runs"
            search={runsSearch}
            onOpen={run => onOpen(getRunPath(run.routine, run.id))}
          />
        )}
        {foundRoutines.length > 0 && (
          <Command.Group heading="Routines">
            {foundRoutines.map(routine => (
              <RoutineCommandItem
                key={routine.name}
                routine={routine}
                value={toRoutineValue(routine)}
                onSelect={() => onOpen(getRoutinePath(routine.name))}
              />
            ))}
          </Command.Group>
        )}
        {isSearching && (
          <RunsGroup
            runs={foundRuns}
            heading="Runs"
            search={runsSearch}
            onOpen={run => onOpen(getRunPath(run.routine, run.id))}
          />
        )}
        {runNowRoutines.length > 0 && (
          <Command.Group heading="Actions">
            {runNowRoutines.map(routine => (
              <RunNowCommandItem
                key={routine.name}
                routine={routine}
                value={toRunNowValue(routine)}
                onStarted={() => onOpen(getRoutinePath(routine.name))}
                onStartError={onStartError}
              />
            ))}
          </Command.Group>
        )}
        <PagesGroup pages={pages} onOpen={onOpen} />
      </Command.List>
    </>
  );
}
