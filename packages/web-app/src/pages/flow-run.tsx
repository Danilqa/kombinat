import { Link, useParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState, PageHeader, RelativeTime } from 'design-system';
import { Box, Grid, HStack, Text } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { findFlow, findFlowRun } from 'domains/routine/flow-run-stages';
import { listFlows } from 'domains/routine/flows';
import { routineNameSchema } from 'domains/routine/ids';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import { runIdSchema } from 'domains/run/ids';
import type { RunKey } from 'domains/run/types';
import { useApprovals } from '@web-app/domains/approval/queries';
import {
  FlowRunProcess,
  FlowRunStateBadge,
  FlowRuns,
  getFlowRunTitle,
} from '@web-app/domains/routine/components';
import { useFlowRuns } from '@web-app/domains/routine/hooks';
import { useRoutines } from '@web-app/domains/routine/queries';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { FLOWS_PATH, getFlowPath } from '@web-app/paths';

interface FlowRunHeaderProps {
  flowRun: FlowRun | undefined;
  id: RunKey;
}

function FlowRunHeader({ flowRun, id }: FlowRunHeaderProps) {
  return (
    <Box as="header" className="mb-6 min-w-0 space-y-2">
      <PageHeader.Title>{flowRun ? getFlowRunTitle(flowRun) : 'Flow run'}</PageHeader.Title>
      <HStack isWrapping align="center" gapX="3" gapY="1.5" className="min-w-0">
        {flowRun && <FlowRunStateBadge flowRun={flowRun} size="medium" />}
        <Text variant="body-sm" font="mono" tone="secondary" className="break-all">
          {id.id}
        </Text>
        {flowRun && (
          <Text variant="body-sm" tone="muted">
            Started <RelativeTime iso={flowRun.start.startedAt} />
          </Text>
        )}
      </HStack>
    </Box>
  );
}

interface FlowRunViewProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
  id: RunKey;
}

function FlowRunView({ flow, approvals, id }: FlowRunViewProps) {
  const { flowRuns, error, isPending } = useFlowRuns(flow, approvals, { isPolling: true });
  const flowRun = findFlowRun(flowRuns, id);
  const isReady = error === null && !isPending;
  return (
    <>
      <FlowRunHeader flowRun={flowRun} id={id} />
      <Grid gap="6" align="start" className="lg:grid-cols-12">
        <Box className="min-w-0 lg:col-span-7">
          {error && <ErrorState message={error.message} />}
          {error === null && isPending && <LoadingState />}
          {isReady && flowRun && <FlowRunProcess flow={flow} flowRun={flowRun} />}
          {isReady && flowRun === undefined && (
            <EmptyState>
              This run is not among the latest runs of {flow.start}.{' '}
              <Text asChild tone="fg" hasHoverUnderline>
                <Link to={getFlowPath(flow.start)}>Open {flow.start}</Link>
              </Text>
            </EmptyState>
          )}
        </Box>
        <Box className="relative min-w-0 lg:sticky lg:top-below-page-header-gap lg:col-span-5 lg:max-h-below-page-header lg:overflow-y-auto">
          <FlowRuns
            flow={flow}
            flowRuns={flowRuns}
            error={error}
            isPending={isPending}
            currentId={id}
          />
        </Box>
      </Grid>
    </>
  );
}

export function FlowRunPage() {
  const params = useParams<'flow' | 'routine' | 'id'>();
  const name = routineNameSchema.parse(params.flow ?? '');
  const id = {
    routine: routineNameSchema.parse(params.routine ?? ''),
    id: runIdSchema.parse(params.id ?? ''),
  };
  const routines = useRoutines({ isPolling: true });
  const approvals = useApprovals({ isPolling: true });
  const error = routines.error ?? approvals.error;
  const flow = routines.data === undefined ? undefined : findFlow(listFlows(routines.data), name);

  return (
    <Box>
      <DocumentTitle title={`${name} flow run ${id.id}`} />
      <Breadcrumbs
        crumbs={[
          { label: 'Flows', to: FLOWS_PATH },
          { label: name, to: getFlowPath(name) },
        ]}
      />
      {error && <ErrorState message={error.message} />}
      {!error && (routines.isPending || approvals.isPending) && <LoadingState />}
      {!error && routines.data && flow === undefined && (
        <ErrorState message={`Unknown flow ${name}`} />
      )}
      {!error && flow && approvals.data && (
        <FlowRunView flow={flow} approvals={approvals.data} id={id} />
      )}
    </Box>
  );
}
