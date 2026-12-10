import { Link } from 'react-router';
import { match } from 'ts-pattern';
import { RelativeTime, StageTrack } from 'design-system';
import type { StageTrackTone } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { getFlowRunTitle } from 'domains/routine/flow-run-state';
import type { RoutineName } from 'domains/routine/ids';
import type { FlowRun, FlowRunState } from 'domains/routine/types';
import { formatRunKey } from 'domains/run/run-key';
import { getFlowRunPath } from '@web-app/paths';
import { FlowRunStateBadge } from '../flow-run-state-badge';

function getCurrentTone(state: FlowRunState): StageTrackTone {
  return match(state)
    .with('needs_you', (): StageTrackTone => 'warning')
    .with('working', (): StageTrackTone => 'info')
    .with('declined', (): StageTrackTone => 'ghost')
    .with('done', (): StageTrackTone => 'positive')
    .exhaustive();
}

interface FlowRunRowProps {
  flow: RoutineName;
  flowRun: FlowRun;
  stageCount: number;
  isCurrent: boolean;
}

export function FlowRunRow({ flow, flowRun, stageCount, isCurrent }: FlowRunRowProps) {
  const { run } = flowRun;
  const title = getFlowRunTitle(flowRun);
  return (
    <Box as="li" data-flow-run={formatRunKey(flowRun.id)}>
      <VStack
        asChild
        surface={isCurrent ? 'neutral-tint' : undefined}
        shadow={isCurrent ? 'stripe-info' : undefined}
        hoverSurface={isCurrent ? undefined : 'hover'}
        focusSurface="hover"
        gap="1"
        className="px-4 py-3 transition-colors"
      >
        <Link to={getFlowRunPath(flow, flowRun.id)} aria-current={isCurrent ? 'page' : undefined}>
          <HStack as="span" align="center" gap="3" className="min-w-0">
            <Text variant="body" tone="fg" className="truncate" title={title}>
              {title}
            </Text>
            <Text variant="body-sm" tone="muted" className="ml-auto shrink-0">
              <RelativeTime iso={flowRun.start.startedAt} />
            </Text>
          </HStack>
          <HStack as="span" align="center" gap="2" className="min-w-0">
            <Text variant="body-sm" tone="muted" className="truncate">
              {run.routine}
            </Text>
            <FlowRunStateBadge flowRun={flowRun} />
            <StageTrack
              label={`Stage ${flowRun.stage + 1} of ${stageCount}`}
              stages={stageCount}
              current={flowRun.stage}
              start={flowRun.startStage}
              tone={getCurrentTone(flowRun.state)}
              className="ml-auto"
            />
          </HStack>
        </Link>
      </VStack>
    </Box>
  );
}
