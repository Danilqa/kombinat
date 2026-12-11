import { Card, ErrorState, LoadingState } from 'design-system';
import { Box } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { RunRecord } from 'domains/run/types';
import { QueryErrorBoundary } from '@web-app/query-boundary';
import { useRuns } from '../../queries';
import { RunsTable } from './runs-table';

interface LoadedRunsProps {
  routine: RoutineName | null;
  latestRun: RunRecord | null;
  hasRoutineColumn: boolean;
}

function LoadedRuns({ routine, latestRun, hasRoutineColumn }: LoadedRunsProps) {
  const { data, error, nextPageError, isFetchingNextPage, loadNextPage } = useRuns(routine, {
    latestRun,
    isPolling: true,
  });
  return (
    <>
      {error && <ErrorState message={error.message} />}
      <Card.Root className="overflow-visible">
        <RunsTable
          runs={data.runs}
          total={data.total}
          hasRoutineColumn={hasRoutineColumn}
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
