import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { ErrorState, PageHeader } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { findFlow, listFlows } from 'domains/routine/flows';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { formatCount } from 'utils/number-format';
import { useSuspenseApprovals } from '@web-app/domains/approval/queries';
import { FlowProcess, FlowRuns } from '@web-app/domains/routine/components';
import { useFlowRuns } from '@web-app/domains/routine/hooks';
import { useRoutines } from '@web-app/domains/routine/queries';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { FLOWS_PATH } from '@web-app/paths';
import { QueryErrorBoundary } from '@web-app/query-boundary';

interface LoadedFlowRunsProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
  hasPageError: boolean;
}

function LoadedFlowRuns({ flow, approvals, hasPageError }: LoadedFlowRunsProps) {
  const { flowRuns, error } = useFlowRuns(flow, approvals, { isPolling: true });
  return <FlowRuns flow={flow} flowRuns={flowRuns} error={hasPageError ? null : error} />;
}

interface FlowViewProps extends LoadedFlowRunsProps {}

function FlowView({ flow, approvals, hasPageError }: FlowViewProps) {
  return (
    <Grid gap="6" align="start" className="lg:grid-cols-12">
      <Box className="min-w-0 lg:col-span-7">
        <FlowProcess flow={flow} approvals={approvals} />
      </Box>
      <Box className="relative min-w-0 lg:sticky lg:top-below-page-header-gap lg:col-span-5 lg:max-h-below-page-header lg:overflow-y-auto">
        <QueryErrorBoundary
          renderError={error => <FlowRuns flow={flow} flowRuns={[]} error={error} />}
        >
          <LoadedFlowRuns flow={flow} approvals={approvals} hasPageError={hasPageError} />
        </QueryErrorBoundary>
      </Box>
    </Grid>
  );
}

interface FlowFrameProps {
  name: RoutineName;
  aside?: ReactNode;
  children: ReactNode;
}

function FlowFrame({ name, aside, children }: FlowFrameProps) {
  return (
    <>
      <Breadcrumbs crumbs={[{ label: 'Flows', to: FLOWS_PATH }]} title={name} aside={aside} />
      {children}
    </>
  );
}

interface FlowContentProps {
  name: RoutineName;
}

function FlowContent({ name }: FlowContentProps) {
  const routines = useRoutines({ isPolling: true });
  const approvals = useSuspenseApprovals({ isPolling: true });
  const error = routines.error ?? approvals.error;
  const flow = findFlow(listFlows(routines.data), name);
  return (
    <FlowFrame
      name={name}
      aside={
        flow && (
          <PageHeader.Aside>{formatCount(flow.steps.flat().length, 'routine')}</PageHeader.Aside>
        )
      }
    >
      {error && <ErrorState message={error.message} />}
      {flow === undefined ? (
        <ErrorState message={`Unknown flow ${name}`} />
      ) : (
        <FlowView flow={flow} approvals={approvals.data} hasPageError={error !== null} />
      )}
    </FlowFrame>
  );
}

export function FlowPage() {
  const name = routineNameSchema.parse(useParams<'flow'>().flow ?? '');
  return (
    <Box>
      <DocumentTitle title={`${name} flow`} />
      <QueryErrorBoundary
        renderError={error => (
          <FlowFrame name={name}>
            <ErrorState message={error.message} />
          </FlowFrame>
        )}
      >
        <FlowContent name={name} />
      </QueryErrorBoundary>
    </Box>
  );
}
