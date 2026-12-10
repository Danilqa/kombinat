import { EmptyState, ErrorState, LoadingState, PageHeader, SectionHeader } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { listFlows } from 'domains/routine/flows';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { formatCount } from 'utils/number-format';
import { useApprovals } from '@web-app/domains/approval/queries';
import { FlowProcess, FlowRuns } from '@web-app/domains/routine/components';
import { useRoutines, useRoutinesRuns } from '@web-app/domains/routine/queries';
import { DocumentTitle } from '@web-app/layout';

interface FlowSectionProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
}

function FlowSection({ flow, approvals }: FlowSectionProps) {
  const runs = useRoutinesRuns(
    flow.steps.flat().map(({ name }) => name),
    { isPolling: true },
  );
  return (
    <Box as="section" aria-label={flow.start}>
      <SectionHeader.Root
        aside={
          <SectionHeader.Aside>
            {formatCount(flow.steps.flat().length, 'routine')}
          </SectionHeader.Aside>
        }
      >
        {flow.start}
      </SectionHeader.Root>
      <Grid gap="6" align="start" className="lg:grid-cols-12">
        <Box className="min-w-0 lg:col-span-7">
          <FlowProcess flow={flow} approvals={approvals} />
        </Box>
        <Box className="min-w-0 lg:col-span-5">
          <FlowRuns flow={flow} runs={runs} approvals={approvals} />
        </Box>
      </Grid>
    </Box>
  );
}

interface FlowsViewProps {
  flows: Flow<RoutineSummary>[];
  approvals: Approval[];
}

function FlowsView({ flows, approvals }: FlowsViewProps) {
  if (flows.length === 0) {
    return (
      <EmptyState>
        No flows yet. A routine joins a flow when its startsAfter names another routine.
      </EmptyState>
    );
  }
  return (
    <Box className="space-y-10">
      {flows.map(flow => (
        <FlowSection key={flow.start} flow={flow} approvals={approvals} />
      ))}
    </Box>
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
        <FlowsView flows={flows} approvals={approvals.data} />
      )}
    </Box>
  );
}
