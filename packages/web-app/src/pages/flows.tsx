import { Link } from 'react-router';
import { Badge, Card, EmptyState, ErrorState, PageHeader, RelativeTime } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { checkNeedsDecision } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import { formatFlowSteps } from 'domains/routine/flow-labels';
import { listFlowApprovals, listFlows } from 'domains/routine/flows';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { formatCount } from 'utils/number-format';
import { useSuspenseApprovals } from '@web-app/domains/approval/queries';
import { FlowRunStateBadge } from '@web-app/domains/routine/components';
import { useFlowRuns } from '@web-app/domains/routine/hooks';
import { useRoutines } from '@web-app/domains/routine/queries';
import { DocumentTitle } from '@web-app/layout';
import { getFlowPath } from '@web-app/paths';
import { QueryBoundary, QueryErrorBoundary } from '@web-app/query-boundary';

function RunsNotLoaded() {
  return (
    <Text variant="body-sm" tone="muted">
      Runs could not be loaded
    </Text>
  );
}

interface FlowRowRunsProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
}

function FlowRowRuns({ flow, approvals }: FlowRowRunsProps) {
  const { flowRuns, hasLoadedRuns, error } = useFlowRuns(flow, approvals, { isPolling: true });
  const [newest] = flowRuns;
  if (error !== null && !hasLoadedRuns) return <RunsNotLoaded />;
  if (newest === undefined) {
    return (
      <Text variant="body-sm" tone="muted">
        No runs yet
      </Text>
    );
  }
  // The time comes first, so its width, which changes as it counts up, moves no badge.
  return (
    <>
      <Text variant="body-sm" tone="muted">
        <RelativeTime iso={newest.run.endedAt ?? newest.run.startedAt} />
      </Text>
      <FlowRunStateBadge flowRun={newest} />
    </>
  );
}

interface FlowRowAsideProps extends FlowRowRunsProps {}

function FlowRowAside({ flow, approvals }: FlowRowAsideProps) {
  const waitingCount = listFlowApprovals(flow, approvals).filter(checkNeedsDecision).length;
  if (waitingCount > 0) {
    return (
      <Badge variant="warning" size="small">
        {waitingCount} waiting for you
      </Badge>
    );
  }
  return (
    <QueryBoundary fallback={null} renderError={() => <RunsNotLoaded />}>
      <FlowRowRuns flow={flow} approvals={approvals} />
    </QueryBoundary>
  );
}

interface FlowListProps {
  flows: Flow<RoutineSummary>[];
  approvals: Approval[];
}

function FlowList({ flows, approvals }: FlowListProps) {
  if (flows.length === 0) {
    return (
      <EmptyState>
        No flows yet. A routine joins a flow when its startsAfter names another routine.
      </EmptyState>
    );
  }
  return (
    <Card.Root>
      <Box as="ul" aria-label="Flows" divider="faint">
        {flows.map(flow => (
          <Box key={flow.start} as="li">
            <VStack
              asChild
              hoverSurface="hover"
              focusSurface="hover"
              gap="1"
              className="px-4 py-3 transition-colors"
            >
              <Link to={getFlowPath(flow.start)}>
                <HStack as="span" align="center" gap="3" className="min-h-6 min-w-0">
                  <Text variant="body" weight="medium" tone="fg" className="truncate">
                    {flow.start}
                  </Text>
                  <HStack as="span" align="center" gap="2" className="ml-auto shrink-0">
                    <FlowRowAside flow={flow} approvals={approvals} />
                  </HStack>
                </HStack>
                <Text variant="body-sm" tone="muted" className="truncate">
                  {formatFlowSteps(flow)}
                </Text>
              </Link>
            </VStack>
          </Box>
        ))}
      </Box>
    </Card.Root>
  );
}

interface FlowsHeaderProps {
  count?: number;
}

function FlowsHeader({ count }: FlowsHeaderProps) {
  return (
    <PageHeader.Root
      title="Flows"
      aside={
        count !== undefined && <PageHeader.Aside>{formatCount(count, 'flow')}</PageHeader.Aside>
      }
    />
  );
}

function FlowsContent() {
  const routines = useRoutines({ isPolling: true });
  const approvals = useSuspenseApprovals({ isPolling: true });
  const error = routines.error ?? approvals.error;
  const flows = listFlows(routines.data);
  return (
    <>
      <FlowsHeader count={flows.length} />
      {error && <ErrorState message={error.message} />}
      <FlowList flows={flows} approvals={approvals.data} />
    </>
  );
}

export function FlowsPage() {
  return (
    <Box>
      <DocumentTitle title="Flows" />
      <QueryErrorBoundary
        renderError={error => (
          <>
            <FlowsHeader />
            <ErrorState message={error.message} />
          </>
        )}
      >
        <FlowsContent />
      </QueryErrorBoundary>
    </Box>
  );
}
