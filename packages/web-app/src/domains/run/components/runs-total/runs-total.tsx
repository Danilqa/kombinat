import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { QueryErrorBoundary } from '@web-app/query-boundary';
import { useRuns } from '../../queries';

interface LoadedRunsTotalProps {
  routine: RoutineName;
}

function LoadedRunsTotal({ routine }: LoadedRunsTotalProps) {
  const { data } = useRuns(routine);
  return (
    <Text tone="secondary" isNumeric>
      {data.total}
    </Text>
  );
}

interface RunsTotalProps extends LoadedRunsTotalProps {}

export function RunsTotal(props: RunsTotalProps) {
  return (
    <QueryErrorBoundary renderError={() => null}>
      <LoadedRunsTotal {...props} />
    </QueryErrorBoundary>
  );
}
