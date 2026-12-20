import { Plus } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Button,
  ErrorState,
  FilterMenu,
  PageHeader,
  Icon,
  Tooltip,
  type FilterOption,
} from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { ALL_ROUTINES } from 'domains/routine/constants';
import { routineNameSchema } from 'domains/routine/ids';
import { runStatusSchema } from 'domains/run/schemas';
import { getRunStatusLabel } from 'domains/run/status';
import { RoutineFilter } from '@web-app/domains/routine/components';
import { useRoutines } from '@web-app/domains/routine/queries';
import { RunsList } from '@web-app/domains/run/components';
import { RunRetentionMenu } from '@web-app/domains/settings/components';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { NEW_RUN_PATH } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

const ALL_STATUSES = '';

const STATUS_OPTIONS: FilterOption[] = [
  { value: ALL_STATUSES, label: 'All statuses' },
  ...runStatusSchema.options.map(status => ({ value: status, label: getRunStatusLabel(status) })),
];

interface RunsHeaderProps {
  filter?: ReactNode;
}

function RunsHeader({ filter }: RunsHeaderProps) {
  return (
    <PageHeader.Root
      title="Runs"
      aside={
        <HStack
          align="center"
          justify="end"
          gap="2"
          className="min-w-0 grow basis-0 max-sm:contents"
        >
          {filter && (
            <Box className="min-w-0 max-sm:order-last max-sm:w-full">
              <HStack
                align="center"
                gap="2"
                className="-m-1 scrollbar-hidden overflow-x-auto p-1 max-sm:-mx-4 max-sm:px-4"
              >
                {filter}
              </HStack>
            </Box>
          )}
          <HStack align="center" gap="2">
            <RunRetentionMenu />
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <Button asChild variant="soft" size="icon-medium" tapArea="around">
                  <Link to={NEW_RUN_PATH} aria-label="New run">
                    <Icon icon={Plus} size="sm" />
                  </Link>
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>New run</Tooltip.Content>
            </Tooltip.Root>
          </HStack>
        </HStack>
      }
    />
  );
}

function RunsContent() {
  const { data: routines } = useRoutines();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [routine, setRoutine] = useTabSearchParam<string>(
    [ALL_ROUTINES, ...routines.map(({ name }) => name)],
    'routine',
    resultsRef,
  );
  const [status, setStatus] = useTabSearchParam<string>(
    [ALL_STATUSES, ...runStatusSchema.options],
    'status',
    resultsRef,
  );
  const runStatus = runStatusSchema.safeParse(status);
  return (
    <>
      <RunsHeader
        filter={
          <>
            <RoutineFilter routines={routines} routine={routine} onRoutineChange={setRoutine} />
            <FilterMenu
              label="Status"
              pluralLabel="Statuses"
              options={STATUS_OPTIONS}
              value={status}
              selectedLabel={runStatus.success ? getRunStatusLabel(runStatus.data) : null}
              onValueChange={setStatus}
              onClear={() => setStatus(ALL_STATUSES)}
            />
          </>
        }
      />
      <Box ref={resultsRef}>
        {/* A new list for each filter: the virtual table scrolls by a change of the total. */}
        <RunsList
          key={`${routine}/${status}`}
          routine={routine === ALL_ROUTINES ? null : routineNameSchema.parse(routine)}
          latestRun={null}
          status={runStatus.success ? runStatus.data : null}
          hasRoutineColumn={routine === ALL_ROUTINES}
          hasCount
          isFiltered={routine !== ALL_ROUTINES || runStatus.success}
        />
      </Box>
    </>
  );
}

export function RunsPage() {
  return (
    <Box>
      <DocumentTitle title="Runs" />
      <QueryErrorBoundary
        renderError={error => (
          <>
            <RunsHeader />
            <ErrorState message={error.message} />
          </>
        )}
      >
        <RunsContent />
      </QueryErrorBoundary>
    </Box>
  );
}
