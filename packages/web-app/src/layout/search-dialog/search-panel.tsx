import { Search } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge, Command, Kbd, useDebouncedValue, Icon } from 'design-system';
import { HStack } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import { useRoutines } from '@web-app/domains/routine/queries';
import { useRunsSearch } from '@web-app/domains/run/queries';
import { QueryBoundary } from '@web-app/query-boundary';
import { SearchResults, type SearchResultsBase } from './search-results';

const RUNS_SEARCH_DELAY_MS = 150;

interface RunSearchResultsProps extends SearchResultsBase {
  routines: RoutineSummary[];
  routinesError: Error | null;
  runsSearch: string;
}

function RunSearchResults({ routines, routinesError, runsSearch, ...base }: RunSearchResultsProps) {
  const runs = useRunsSearch(runsSearch);
  return (
    <SearchResults
      {...base}
      routines={routines}
      runs={runs.data.runs}
      runsSearch={runsSearch}
      isLoadingRuns={runs.isFetching || runsSearch !== base.search}
      error={routinesError ?? runs.error}
    />
  );
}

interface RoutineSearchResultsProps extends SearchResultsBase {
  runsSearch: string;
}

function RoutineSearchResults({ runsSearch, ...base }: RoutineSearchResultsProps) {
  const routines = useRoutines();
  const deferredRunsSearch = useDeferredValue<string | null>(runsSearch, null);
  return (
    <QueryBoundary
      fallback={
        <SearchResults
          {...base}
          routines={routines.data}
          runs={[]}
          runsSearch={runsSearch}
          isLoadingRuns
          error={routines.error}
        />
      }
      renderError={error => (
        <SearchResults
          {...base}
          routines={routines.data}
          runs={[]}
          runsSearch={runsSearch}
          isLoadingRuns={false}
          error={routines.error ?? error}
        />
      )}
      resetKeys={[runsSearch]}
    >
      {deferredRunsSearch === null ? (
        <SearchResults
          {...base}
          routines={routines.data}
          runs={[]}
          runsSearch={runsSearch}
          isLoadingRuns
          error={routines.error}
        />
      ) : (
        <RunSearchResults
          {...base}
          routines={routines.data}
          routinesError={routines.error}
          runsSearch={deferredRunsSearch}
        />
      )}
    </QueryBoundary>
  );
}

interface SearchPanelProps {
  onClose: () => void;
}

export function SearchPanel({ onClose }: SearchPanelProps) {
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState('');
  const [startError, setStartError] = useState<Error | null>(null);
  const navigate = useNavigate();
  const trimmedSearch = search.trim();
  const runsSearch = useDebouncedValue(trimmedSearch, RUNS_SEARCH_DELAY_MS);

  function openPage(path: string) {
    onClose();
    void navigate(path);
  }

  const base: SearchResultsBase = {
    search: trimmedSearch,
    startError,
    onOpen: openPage,
    onStartError: setStartError,
    onFirstValueChange: setHighlighted,
  };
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
          <Icon icon={Search} size="xs" />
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
      <QueryBoundary
        fallback={
          <SearchResults
            {...base}
            routines={[]}
            runs={[]}
            runsSearch={runsSearch}
            isLoadingRuns
            error={null}
          />
        }
        renderError={error => (
          <SearchResults
            {...base}
            routines={[]}
            runs={[]}
            runsSearch={runsSearch}
            isLoadingRuns={false}
            error={error}
          />
        )}
      >
        <RoutineSearchResults {...base} runsSearch={runsSearch} />
      </QueryBoundary>
    </Command.Root>
  );
}
