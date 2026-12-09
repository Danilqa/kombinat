import { History, Play, Search, Workflow } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge, Command, Icon, Kbd, useDebouncedValue, useLiveText } from 'design-system';
import { Text, HStack } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import type { RunRecord } from 'domains/run/types';
import { formatRelativeCompact } from 'utils/date-time';
import { checkMatchesSearch, getSearchExcerpt } from 'utils/search';
import { useRoutines, useStartRoutineRunByName } from '@web-app/domains/routine/queries';
import { useRunsSearch } from '@web-app/domains/run/queries';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { navItems, type NavItem } from '../nav-items';

const RUNS_SEARCH_DELAY_MS = 150;
const RECENT_RUNS_COUNT = 5;
const FOUND_RUNS_COUNT = 20;

function checkRoutineMatches(routine: RoutineSummary, search: string): boolean {
  return checkMatchesSearch(search, [
    routine.name,
    routine.description,
    routine.agent,
    routine.model,
    routine.scheduleHuman,
  ]);
}

function toRoutineValue(routine: RoutineSummary): string {
  return `routine:${routine.name}`;
}

function toRunValue(run: RunRecord): string {
  return `run:${run.routine}/${run.id}`;
}

function toRunNowValue(routine: RoutineSummary): string {
  return `run-now:${routine.name}`;
}

function toPageValue(item: NavItem): string {
  return `page:${item.to}`;
}

function getRunExcerpt(run: RunRecord, search: string): string | null {
  if (search === '') return null;
  return (
    getSearchExcerpt(run.resultText ?? '', search) ?? getSearchExcerpt(run.error ?? '', search)
  );
}

interface RoutineItemProps {
  routine: RoutineSummary;
  onSelect: () => void;
}

function RoutineItem({ routine, onSelect }: RoutineItemProps) {
  return (
    <Command.Item value={toRoutineValue(routine)} onSelect={onSelect}>
      <Workflow aria-hidden="true" />
      <Text weight="medium" tone="fg" className="max-w-1/2 truncate">
        {routine.name}
      </Text>
      <Text tone="muted" className="min-w-0 flex-1 truncate">
        {routine.description}
      </Text>
      {!routine.enabled && (
        <Badge size="small" variant="ghost">
          Disabled
        </Badge>
      )}
      <Badge size="small" className="max-w-40 max-sm:hidden">
        <Text className="truncate">{routine.scheduleHuman}</Text>
      </Badge>
    </Command.Item>
  );
}

interface RunItemProps {
  run: RunRecord;
  excerpt: string | null;
  onSelect: () => void;
}

function RunItem({ run, excerpt, onSelect }: RunItemProps) {
  const startedAgo = useLiveText(now => formatRelativeCompact(run.startedAt, now));
  return (
    <Command.Item value={toRunValue(run)} onSelect={onSelect}>
      <History aria-hidden="true" />
      <Text className="min-w-0 flex-1">
        <HStack as="span" align="baseline" gap="2">
          <Text weight="medium" tone="fg" className="max-w-3/5 shrink-0 truncate">
            {run.routine}
          </Text>
          <Text
            font="mono"
            variant="body-sm"
            tone="muted"
            className="min-w-0 truncate max-sm:hidden"
          >
            {run.id}
          </Text>
        </HStack>
        {excerpt !== null && (
          <Text variant="body-sm" tone="muted" className="block truncate">
            {excerpt}
          </Text>
        )}
      </Text>
      <Text variant="body-sm" tone="muted" isNumeric className="shrink-0 max-sm:hidden">
        {startedAgo}
      </Text>
      <RunStatusBadge run={run} />
    </Command.Item>
  );
}

interface RunsGroupProps {
  runs: RunRecord[];
  heading: string;
  search: string;
  onOpen: (run: RunRecord) => void;
}

function RunsGroup({ runs, heading, search, onOpen }: RunsGroupProps) {
  if (runs.length === 0) return null;
  return (
    <Command.Group heading={heading}>
      {runs.map(run => (
        <RunItem
          key={`${run.routine}/${run.id}`}
          run={run}
          excerpt={getRunExcerpt(run, search)}
          onSelect={() => onOpen(run)}
        />
      ))}
    </Command.Group>
  );
}

interface RunNowItemProps {
  routine: RoutineSummary;
  isStarting: boolean;
  isDisabled: boolean;
  onSelect: () => void;
}

function RunNowItem({ routine, isStarting, isDisabled, onSelect }: RunNowItemProps) {
  return (
    <Command.Item
      value={toRunNowValue(routine)}
      disabled={isDisabled || routine.running}
      onSelect={onSelect}
    >
      <Icon icon={Play} isFilled isPending={isStarting} />
      <Text tone="fg" className="min-w-0 flex-1 truncate">
        Run <Text weight="medium">{routine.name}</Text> now
      </Text>
      {routine.running && (
        <Text variant="body-sm" tone="muted">
          Running
        </Text>
      )}
    </Command.Item>
  );
}

interface SearchPanelProps {
  onClose: () => void;
}

function SearchPanel({ onClose }: SearchPanelProps) {
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState('');
  const [highlightedFirst, setHighlightedFirst] = useState('');
  const navigate = useNavigate();
  const trimmedSearch = search.trim();
  const runsSearch = useDebouncedValue(trimmedSearch, RUNS_SEARCH_DELAY_MS);
  const routines = useRoutines();
  const runs = useRunsSearch(runsSearch);

  function openPage(path: string) {
    onClose();
    void navigate(path);
  }

  const startRun = useStartRoutineRunByName(routine => openPage(getRoutinePath(routine)));

  const isSearching = trimmedSearch !== '';
  const isLoadingRuns = runs.isFetching || runsSearch !== trimmedSearch;
  const allRoutines = routines.data ?? [];
  const foundRoutines = allRoutines.filter(routine => checkRoutineMatches(routine, trimmedSearch));
  const runNowRoutines = isSearching
    ? allRoutines.filter(routine => checkMatchesSearch(trimmedSearch, ['Run now', routine.name]))
    : [];
  const foundRuns =
    runs.data?.runs.slice(0, isSearching ? FOUND_RUNS_COUNT : RECENT_RUNS_COUNT) ?? [];
  const pages = navItems.filter(item => checkMatchesSearch(trimmedSearch, [item.label]));
  const error = routines.error ?? runs.error ?? startRun.error;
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
              <RoutineItem
                key={routine.name}
                routine={routine}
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
              <RunNowItem
                key={routine.name}
                routine={routine}
                isStarting={startRun.isPending && startRun.variables === routine.name}
                isDisabled={startRun.isPending}
                onSelect={() => startRun.mutate(routine.name)}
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

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} title="Search">
      <SearchPanel onClose={() => onOpenChange(false)} />
    </Command.Dialog>
  );
}
