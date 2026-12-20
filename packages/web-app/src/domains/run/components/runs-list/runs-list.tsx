import { Card, ErrorState, LoadingState } from 'design-system';
import { Box } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { RunRecord, RunStatus } from 'domains/run/types';
import { QueryErrorBoundary } from '@web-app/query-boundary';
import { useRuns } from '../../queries';
import { RunsTable } from './runs-table';

interface LoadedRunsProps {
  routine: RoutineName | null;
  status?: RunStatus | null;
  latestRun: RunRecord | null;
  hasRoutineColumn: boolean;
  hasCount?: boolean;
  isFiltered?: boolean;
}

function LoadedRuns({
  routine,
  status = null,
  latestRun,
  hasRoutineColumn,
  hasCount = false,
  isFiltered = false,
}: LoadedRunsProps) {
  const { data, error, nextPageError, isFetchingNextPage, loadNextPage } = useRuns(routine, {
    latestRun,
    status,
    isPolling: true,
  });
  return (
    <>
      {error && <ErrorState message={error.message} />}
      <Card.Root className="overflow-visible">
        <RunsTable
          runs={data.runs}
          filters={`${routine}/${status}`}
          total={data.total}
          hasRoutineColumn={hasRoutineColumn}
          hasCount={hasCount}
          isFiltered={isFiltered}
          onEndReached={loadNextPage}
        />
      </Card.Root>
      {isFetchingNextPage && <LoadingState />}
      {nextPageError && (
        <Box className="mt-4">
          <ErrorState message={nextPageError.message} />
        </Box>
      )}
    </>
  );
}

interface RunsListProps extends LoadedRunsProps {}

export function RunsList(props: RunsListProps) {
  return (
    <Box>
      <QueryErrorBoundary>
        <LoadedRuns {...props} />
      </QueryErrorBoundary>
    </Box>
  );
}
