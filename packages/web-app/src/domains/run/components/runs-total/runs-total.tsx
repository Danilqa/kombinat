import { match } from 'ts-pattern';
import { PageHeader } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { formatCount } from 'utils/number-format';
import { QueryErrorBoundary } from '@web-app/query-boundary';
import { useRuns } from '../../queries';

type RunsTotalLook = 'count' | 'label';

interface LoadedRunsTotalProps {
  routine: RoutineName | null;
  look: RunsTotalLook;
}

function LoadedRunsTotal({ routine, look }: LoadedRunsTotalProps) {
  const { data } = useRuns(routine);
  return match(look)
    .with('count', () => (
      <Text tone="secondary" isNumeric>
        {data.total}
      </Text>
    ))
    .with('label', () => <PageHeader.Aside>{formatCount(data.total, 'run')}</PageHeader.Aside>)
    .exhaustive();
}

interface RunsTotalProps extends LoadedRunsTotalProps {}

export function RunsTotal(props: RunsTotalProps) {
  return (
    <QueryErrorBoundary renderError={() => null}>
      <LoadedRunsTotal {...props} />
    </QueryErrorBoundary>
  );
}
