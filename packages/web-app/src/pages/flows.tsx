import { Link } from 'react-router';
import { match } from 'ts-pattern';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  RelativeTime,
} from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { checkNeedsDecision } from 'domains/approval/labels';
import type { Approval } from 'domains/approval/types';
import { listFlowApprovals, listFlowStages, listFlows } from 'domains/routine/flows';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { formatCount } from 'utils/number-format';
import { useApprovals } from '@web-app/domains/approval/queries';
import { FlowRunStateBadge } from '@web-app/domains/routine/components';
import { useFlowRuns } from '@web-app/domains/routine/hooks';
import { useRoutines } from '@web-app/domains/routine/queries';
import { DocumentTitle } from '@web-app/layout';
import { getFlowPath } from '@web-app/paths';

function formatFlowSteps(flow: Flow<RoutineSummary>): string {
  return listFlowStages(flow)
    .map(stage =>
      match(stage)
        .with({ kind: 'approval' }, () => 'Your approval')
        .with({ kind: 'routines' }, ({ routines }) => routines.map(({ name }) => name).join(' + '))
        .exhaustive(),
    )
    .join(' → ');
}

interface FlowRowAsideProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
}

function FlowRowAside({ flow, approvals }: FlowRowAsideProps) {
  const { flowRuns, isPending } = useFlowRuns(flow, approvals, { isPolling: true });
  const waitingCount = listFlowApprovals(flow, approvals).filter(checkNeedsDecision).length;
  const [newest] = flowRuns;
  if (waitingCount > 0) {
    return (
      <Badge variant="warning" size="small">
        {waitingCount} waiting for you
      </Badge>
    );
  }
  if (isPending) return null;
  if (newest === undefined) {
    return (
      <Text variant="body-sm" tone="muted">
        No runs yet
      </Text>
    );
  }
  return (
    <>
      <FlowRunStateBadge flowRun={newest} />
      <Text variant="body-sm" tone="muted">
        <RelativeTime iso={newest.run.endedAt ?? newest.run.startedAt} />
      </Text>
    </>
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

export function FlowsPage() {
  const routines = useRoutines({ isPolling: true });
  const approvals = useApprovals({ isPolling: true });
  const error = routines.error ?? approvals.error;
  const isPending = routines.isPending || approvals.isPending;
  const flows = routines.data === undefined ? null : listFlows(routines.data);

  return (
    <Box>
      <DocumentTitle title="Flows" />
      <PageHeader.Root
        title="Flows"
        aside={
          flows !== null &&
          flows.length > 0 && (
            <PageHeader.Aside>{formatCount(flows.length, 'flow')}</PageHeader.Aside>
          )
        }
      />
      {error && <ErrorState message={error.message} />}
      {!error && isPending && <LoadingState />}
      {!error && flows !== null && approvals.data && (
        <FlowList flows={flows} approvals={approvals.data} />
      )}
    </Box>
  );
}
