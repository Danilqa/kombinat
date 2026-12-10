import { Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge, Command, Kbd, useDebouncedValue } from 'design-system';
import { Text, HStack } from 'design-system/primitives';
import { checkRoutineMatchesSearch } from 'domains/routine/search';
import { checkMatchesSearch } from 'utils/search';
import { RoutineCommandItem, RunNowCommandItem } from '@web-app/domains/routine/components';
import { useRoutines } from '@web-app/domains/routine/queries';
import { useRunsSearch } from '@web-app/domains/run/queries';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { searchPages } from '../nav-items';
import { toPageValue, toRoutineValue, toRunNowValue, toRunValue } from './command-values';
import { RunsGroup } from './runs-group';

const RUNS_SEARCH_DELAY_MS = 150;
const RECENT_RUNS_COUNT = 5;
const FOUND_RUNS_COUNT = 20;

interface SearchPanelProps {
  onClose: () => void;
}

export function SearchPanel({ onClose }: SearchPanelProps) {
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState('');
  const [highlightedFirst, setHighlightedFirst] = useState('');
  const [startError, setStartError] = useState<Error | null>(null);
  const navigate = useNavigate();
  const trimmedSearch = search.trim();
  const runsSearch = useDebouncedValue(trimmedSearch, RUNS_SEARCH_DELAY_MS);
  const routines = useRoutines();
  const runs = useRunsSearch(runsSearch);

  function openPage(path: string) {
    onClose();
    void navigate(path);
  }

  const isSearching = trimmedSearch !== '';
  const isLoadingRuns = runs.isFetching || runsSearch !== trimmedSearch;
  const allRoutines = routines.data ?? [];
  const foundRoutines = allRoutines.filter(routine =>
    checkRoutineMatchesSearch(routine, trimmedSearch),
  );
  const runNowRoutines = isSearching
    ? allRoutines.filter(routine => checkMatchesSearch(trimmedSearch, ['Run now', routine.name]))
    : [];
  const foundRuns =
    runs.data?.runs.slice(0, isSearching ? FOUND_RUNS_COUNT : RECENT_RUNS_COUNT) ?? [];
  const pages = searchPages.filter(item => checkMatchesSearch(trimmedSearch, [item.label]));
  const error = routines.error ?? runs.error ?? startError;
  const routineAndRunValues = isSearching
    ? [...foundRoutines.map(toRoutineValue), ...foundRuns.map(toRunValue)]
    : [...foundRuns.map(toRunValue), ...foundRoutines.map(toRoutineValue)];
  const firstValue =
    [...routineAndRunValues, ...runNowRoutines.map(toRunNowValue), ...pages.map(toPageValue)][0] ??
    '';
  // Runs load after routines, so the first result can change after cmdk has highlighted one.
  if (firstValue !== highlightedFirst) {
    setHighlightedFirst(firstValue);
    setHighlighted(firstValue);
  }
  return (
    <Command.Root
      label="Search"
      shouldFilter={false}
      loop
      value={highlighted}
      onValueChange={setHighlighted}
    >
      <Command.Header>
        <Badge size="small">
          <Search aria-hidden="true" />
          Search
        </Badge>
        <HStack
          as="span"
          variant="body-sm"
          tone="muted"
          align="center"
          gap="1.5"
          className="max-sm:hidden"
        >
          <Kbd>↵</Kbd> to open, <Kbd>esc</Kbd> to close
        </HStack>
      </Command.Header>
      <Command.Input
        value={search}
        onValueChange={setSearch}
        placeholder="Search routines, runs and pages"
      />
      {error && (
        <Text role="alert" as="p" variant="body" tone="negative" className="m-1.5 px-2.5 py-2">
          {error.message}
        </Text>
      )}
      {isLoadingRuns ? (
        foundRuns.length === 0 && <Command.Loading>Searching runs…</Command.Loading>
      ) : (
        <Command.Empty>No results for “{trimmedSearch}”</Command.Empty>
      )}
      <Command.List>
        {!isSearching && (
          <RunsGroup
            runs={foundRuns}
            heading="Recent runs"
            search={runsSearch}
            onOpen={run => openPage(getRunPath(run.routine, run.id))}
          />
        )}
        {foundRoutines.length > 0 && (
          <Command.Group heading="Routines">
            {foundRoutines.map(routine => (
              <RoutineCommandItem
                key={routine.name}
                routine={routine}
                value={toRoutineValue(routine)}
                onSelect={() => openPage(getRoutinePath(routine.name))}
              />
            ))}
          </Command.Group>
        )}
        {isSearching && (
          <RunsGroup
            runs={foundRuns}
            heading="Runs"
            search={runsSearch}
            onOpen={run => openPage(getRunPath(run.routine, run.id))}
          />
        )}
        {runNowRoutines.length > 0 && (
          <Command.Group heading="Actions">
            {runNowRoutines.map(routine => (
              <RunNowCommandItem
                key={routine.name}
                routine={routine}
                value={toRunNowValue(routine)}
                onStarted={() => openPage(getRoutinePath(routine.name))}
                onStartError={setStartError}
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
                onSelect={() => openPage(item.to)}
              >
                <item.icon aria-hidden="true" />
                <Text tone="fg">{item.label}</Text>
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>
    </Command.Root>
  );
}
