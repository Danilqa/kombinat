import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { ErrorState, PageHeader, RelativeTime } from 'design-system';
import { Box, Grid, HStack, Text } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { getFlowRunTitle } from 'domains/routine/flow-run-state';
import { findFlowRun } from 'domains/routine/flow-runs';
import { findFlow, listFlows } from 'domains/routine/flows';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import { runIdSchema } from 'domains/run/ids';
import type { RunKey } from 'domains/run/types';
import { useSuspenseApprovals } from '@web-app/domains/approval/queries';
import { FlowRunProcess, FlowRunStateBadge, FlowRuns } from '@web-app/domains/routine/components';
import { useFlowRuns } from '@web-app/domains/routine/hooks';
import { useFlowRunRuns } from '@web-app/domains/run/queries';
import { useRoutines } from '@web-app/domains/routine/queries';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { FLOWS_PATH, getFlowPath } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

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

interface FlowRunLayoutProps {
  id: RunKey;
  flowRun?: FlowRun | undefined;
  process: ReactNode;
  runs: ReactNode;
}

function FlowRunLayout({ id, flowRun, process, runs }: FlowRunLayoutProps) {
  return (
    <>
      <FlowRunHeader flowRun={flowRun} id={id} />
      <Grid gap="6" align="start" className="lg:grid-cols-12">
        <Box className="min-w-0 lg:col-span-7">{process}</Box>
        <Box className="relative min-w-0 lg:sticky lg:top-below-page-header-gap lg:col-span-5 lg:max-h-below-page-header lg:overflow-y-auto">
          {runs}
        </Box>
      </Grid>
    </>
  );
}

interface LoadedFlowRunProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
  id: RunKey;
  hasPageError: boolean;
}

function LoadedFlowRun({ flow, approvals, id, hasPageError }: LoadedFlowRunProps) {
  const flowRunRuns = useFlowRunRuns(id, { isPolling: true });
  const flowRunsQuery = useFlowRuns(flow, approvals, {
    isPolling: true,
    extraRuns: flowRunRuns.data,
  });
  const runsError = flowRunsQuery.error ?? flowRunRuns.error;
  const error = hasPageError ? null : runsError;
  const flowRun = findFlowRun(flowRunsQuery.allFlowRuns, id);
  return (
    <FlowRunLayout
      id={id}
      flowRun={flowRun}
      process={
        <>
          {error && flowRun === undefined && <ErrorState message={error.message} />}
          {flowRun && <FlowRunProcess flow={flow} flowRun={flowRun} />}
          {!hasPageError && runsError === null && flowRun === undefined && (
            <>
              <ErrorState message="Flow run not found" />
              <Text asChild tone="fg" hasHoverUnderline>
                <Link to={getFlowPath(flow.start)}>Open {flow.start}</Link>
              </Text>
            </>
          )}
        </>
      }
      runs={<FlowRuns flow={flow} flowRuns={flowRunsQuery.flowRuns} error={error} currentId={id} />}
    />
  );
}

interface FlowRunViewProps extends LoadedFlowRunProps {}

function FlowRunView(props: FlowRunViewProps) {
  const { flow, id } = props;
  return (
    <QueryErrorBoundary
      renderError={error => (
        <FlowRunLayout
          id={id}
          process={<ErrorState message={error.message} />}
          runs={<FlowRuns flow={flow} flowRuns={[]} error={error} currentId={id} />}
        />
      )}
    >
      <LoadedFlowRun {...props} />
    </QueryErrorBoundary>
  );
}

interface FlowRunContentProps {
  name: RoutineName;
  id: RunKey;
}

function FlowRunContent({ name, id }: FlowRunContentProps) {
  const routines = useRoutines({ isPolling: true });
  const approvals = useSuspenseApprovals({ isPolling: true });
  const error = routines.error ?? approvals.error;
  const flow = findFlow(listFlows(routines.data), name);
  return (
    <>
      {error && <ErrorState message={error.message} />}
      {flow === undefined ? (
        <ErrorState message={`Unknown flow ${name}`} />
      ) : (
        <FlowRunView flow={flow} approvals={approvals.data} id={id} hasPageError={error !== null} />
      )}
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

  return (
    <Box>
      <DocumentTitle title={`${name} flow run ${id.id}`} />
      <Breadcrumbs
        crumbs={[
          { label: 'Flows', to: FLOWS_PATH },
          { label: name, to: getFlowPath(name) },
        ]}
      />
      <QueryErrorBoundary>
        <FlowRunContent name={name} id={id} />
      </QueryErrorBoundary>
    </Box>
  );
}
