import { useParams } from 'react-router';
import { ErrorState, LoadingState, PageHeader } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { findFlow } from 'domains/routine/flow-run-stages';
import { listFlows } from 'domains/routine/flows';
import { routineNameSchema } from 'domains/routine/ids';
import type { Flow, RoutineSummary } from 'domains/routine/types';
import { formatCount } from 'utils/number-format';
import { useApprovals } from '@web-app/domains/approval/queries';
import { FlowProcess, FlowRuns } from '@web-app/domains/routine/components';
import { useFlowRuns } from '@web-app/domains/routine/hooks';
import { useRoutines } from '@web-app/domains/routine/queries';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { FLOWS_PATH } from '@web-app/paths';

interface FlowViewProps {
  flow: Flow<RoutineSummary>;
  approvals: Approval[];
}

function FlowView({ flow, approvals }: FlowViewProps) {
  const { flowRuns, error, isPending } = useFlowRuns(flow, approvals, { isPolling: true });
  return (
    <Grid gap="6" align="start" className="lg:grid-cols-12">
      <Box className="min-w-0 lg:col-span-7">
        <FlowProcess flow={flow} approvals={approvals} />
      </Box>
      <Box className="relative min-w-0 lg:sticky lg:top-below-page-header-gap lg:col-span-5 lg:max-h-below-page-header lg:overflow-y-auto">
        <FlowRuns flow={flow} flowRuns={flowRuns} error={error} isPending={isPending} />
      </Box>
    </Grid>
  );
}

export function FlowPage() {
  const name = routineNameSchema.parse(useParams<'flow'>().flow ?? '');
  const routines = useRoutines({ isPolling: true });
  const approvals = useApprovals({ isPolling: true });
  const error = routines.error ?? approvals.error;
  const flow = routines.data === undefined ? undefined : findFlow(listFlows(routines.data), name);

  return (
    <Box>
      <DocumentTitle title={`${name} flow`} />
      <Breadcrumbs
        crumbs={[{ label: 'Flows', to: FLOWS_PATH }]}
        aside={
          flow && (
            <PageHeader.Aside>{formatCount(flow.steps.flat().length, 'routine')}</PageHeader.Aside>
          )
        }
      />
      <Box as="header" className="mb-6 min-w-0">
        <PageHeader.Title>{name}</PageHeader.Title>
      </Box>
      {error && <ErrorState message={error.message} />}
      {!error && (routines.isPending || approvals.isPending) && <LoadingState />}
      {!error && routines.data && flow === undefined && (
        <ErrorState message={`Unknown flow ${name}`} />
      )}
      {!error && flow && approvals.data && <FlowView flow={flow} approvals={approvals.data} />}
    </Box>
  );
}
