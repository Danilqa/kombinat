import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Icon, RelativeTime, StatusDot } from 'design-system';
import { Box, Grid, HStack, Text } from 'design-system/primitives';
import { toApprovalFlowRunKey } from 'domains/approval/records';
import type { Approval } from 'domains/approval/types';
import { getRunSummary } from 'domains/run/outcome';
import { findFlowOfRoutine, listFlows } from 'domains/routine/flows';
import type { Flow, FlowRoutine } from 'domains/routine/types';
import { FLOWS_PATH, getFlowRunPath } from '@web-app/paths';
import { QueryBoundary } from '@web-app/query-boundary';
import { useInboxRoutines } from '../../queries';
import { InboxSectionHeader } from './inbox-section-header';

const LABEL = 'Waiting for your approval';

interface ApprovalRowProps {
  approval: Approval;
  flows: Flow<FlowRoutine>[];
  onClick: () => void;
}

function ApprovalRow({ approval, flows, onClick }: ApprovalRowProps) {
  const flow = findFlowOfRoutine(flows, approval.nextRoutine);
  const summary = getRunSummary({ error: null, resultText: approval.result });
  return (
    <Box as="li">
      <Grid
        asChild
        hoverSurface="hover"
        focusSurface="hover"
        gapX="3"
        gapY="0.5"
        align="center"
        className="grid-cols-fit-fill px-4 py-3 transition-colors"
      >
        <Link
          to={flow ? getFlowRunPath(flow.start, toApprovalFlowRunKey(approval)) : FLOWS_PATH}
          onClick={onClick}
        >
          <StatusDot aria-hidden="true" tone="warning" isLowercaseAligned />
          <HStack as="span" align="center" gap="1.5" className="min-w-0">
            <Text variant="body" weight="medium" tone="fg" className="min-w-0 truncate">
              {approval.reviewedRun.routine}
            </Text>
            <Icon icon={ArrowRight} size="xs" tone="faint" className="shrink-0" />
            <Text className="sr-only">before</Text>
            <Text variant="body-sm" tone="muted" className="max-w-1/3 shrink-0 truncate">
              {approval.nextRoutine}
            </Text>
            <Text variant="body-sm" tone="muted" className="ml-auto shrink-0 pl-2">
              <RelativeTime iso={approval.run?.endedAt ?? approval.requestedAt} />
            </Text>
          </HStack>
          {summary && (
            <Text
              variant="body-sm"
              tone="secondary"
              className="col-start-2 truncate"
              title={summary}
            >
              {summary}
            </Text>
          )}
        </Link>
      </Grid>
    </Box>
  );
}

interface ApprovalListProps {
  approvals: Approval[];
  flows: Flow<FlowRoutine>[];
  onApprovalClick: () => void;
}

function ApprovalList({ approvals, flows, onApprovalClick }: ApprovalListProps) {
  return (
    <Box as="section" aria-label={LABEL}>
      <InboxSectionHeader label={LABEL} count={approvals.length} />
      <Box as="ul" divider="default">
        {approvals.map(approval => (
          <ApprovalRow
            key={approval.id}
            approval={approval}
            flows={flows}
            onClick={onApprovalClick}
          />
        ))}
      </Box>
    </Box>
  );
}

interface FlowApprovalListProps extends Omit<ApprovalListProps, 'flows'> {}

function FlowApprovalList(props: FlowApprovalListProps) {
  const { data: routines } = useInboxRoutines();
  return <ApprovalList {...props} flows={listFlows(routines)} />;
}

interface ApprovalSectionProps extends FlowApprovalListProps {}

export function ApprovalSection(props: ApprovalSectionProps) {
  return (
    <QueryBoundary
      fallback={<ApprovalList {...props} flows={[]} />}
      renderError={() => <ApprovalList {...props} flows={[]} />}
    >
      <FlowApprovalList {...props} />
    </QueryBoundary>
  );
}
