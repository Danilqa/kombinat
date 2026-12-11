import { useLayoutEffect } from 'react';
import { Command } from 'design-system';
import { Text } from 'design-system/primitives';
import { checkRoutineMatchesSearch } from 'domains/routine/search';
import type { RoutineSummary } from 'domains/routine/types';
import type { RunRecord } from 'domains/run/types';
import { checkMatchesSearch } from 'utils/search';
import { RoutineCommandItem, RunNowCommandItem } from '@web-app/domains/routine/components';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { navItems } from '../nav-items';
import { toPageValue, toRoutineValue, toRunNowValue, toRunValue } from './command-values';
import { RunsGroup } from './runs-group';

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
  const shownError = error ?? startError;
  const routineAndRunValues = isSearching
    ? [...foundRoutines.map(toRoutineValue), ...foundRuns.map(toRunValue)]
    : [...foundRuns.map(toRunValue), ...foundRoutines.map(toRoutineValue)];
  const firstValue =
    [...routineAndRunValues, ...runNowRoutines.map(toRunNowValue), ...pages.map(toPageValue)][0] ??
    '';
  useLayoutEffect(() => onFirstValueChange(firstValue), [firstValue, onFirstValueChange]);

  return (
    <>
      {shownError && (
        <Text role="alert" as="p" variant="body" tone="negative" className="m-1.5 px-2.5 py-2">
          {shownError.message}
        </Text>
      )}
      {isLoadingRuns ? (
        foundRuns.length === 0 && <Command.Loading>Searching runs…</Command.Loading>
      ) : (
        <Command.Empty>No results for “{search}”</Command.Empty>
      )}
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
        {pages.length > 0 && (
          <Command.Group heading="Pages">
            {pages.map(item => (
              <Command.Item
                key={item.to}
                value={toPageValue(item)}
                onSelect={() => onOpen(item.to)}
              >
                <item.icon aria-hidden="true" />
                <Text tone="fg">{item.label}</Text>
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>
    </>
  );
}
