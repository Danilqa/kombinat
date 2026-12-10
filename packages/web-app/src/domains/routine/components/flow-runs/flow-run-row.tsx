import { Link } from 'react-router';
import { match } from 'ts-pattern';
import { Badge, RelativeTime, StageTrack } from 'design-system';
import type { BadgeVariant, StageTrackTone } from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { checkNeedsDecision, getApprovalStateLabel } from 'domains/approval/labels';
import { getFlowCardStateLabel } from 'domains/routine/flow-cards';
import type { FlowCard, FlowCardState } from 'domains/routine/types';
import { getRunSummary } from 'domains/run/outcome';
import { checkIsRunActive } from 'domains/run/status';
import { getRunPath } from '@web-app/paths';

function getStateVariant(state: FlowCardState): BadgeVariant {
  return match(state)
    .with('needs_you', (): BadgeVariant => 'warning')
    .with('working', (): BadgeVariant => 'info')
    .with('declined', (): BadgeVariant => 'ghost')
    .with('done', (): BadgeVariant => 'neutral')
    .exhaustive();
}

function getCurrentTone(state: FlowCardState): StageTrackTone {
  return match(state)
    .with('needs_you', (): StageTrackTone => 'warning')
    .with('working', (): StageTrackTone => 'info')
    .with('declined', (): StageTrackTone => 'ghost')
    .with('done', (): StageTrackTone => 'positive')
    .exhaustive();
}

function listTrackSegments(card: FlowCard, stageCount: number): StageTrackTone[] {
  return Array.from({ length: stageCount }, (_, index): StageTrackTone => {
    if (index < card.startStage) return 'faint';
    if (index < card.stage) return 'positive';
    return index === card.stage ? getCurrentTone(card.state) : 'strong';
  });
}

function getStateLabel(card: FlowCard): string {
  return card.approval !== null && checkNeedsDecision(card.approval)
    ? getApprovalStateLabel('waiting')
    : getFlowCardStateLabel(card.state);
}

interface FlowRunRowProps {
  card: FlowCard;
  stageCount: number;
}

export function FlowRunRow({ card, stageCount }: FlowRunRowProps) {
  const { run, start } = card;
  const summary =
    getRunSummary(start) ||
    `${start.routine} ${checkIsRunActive(start) ? 'is running' : 'has not reported yet'}`;
  return (
    <Box as="li">
      <VStack
        asChild
        hoverSurface="hover"
        focusSurface="hover"
        gap="1"
        className="px-4 py-3 transition-colors"
      >
        <Link to={getRunPath(run.routine, run.id)}>
          <HStack as="span" align="center" gap="3" className="min-w-0">
            <Text variant="body" tone="fg" className="truncate" title={summary}>
              {summary}
            </Text>
            <Text variant="body-sm" tone="muted" className="ml-auto shrink-0">
              <RelativeTime iso={run.endedAt ?? run.startedAt} />
            </Text>
          </HStack>
          <HStack as="span" align="center" gap="2" className="min-w-0">
            <Text variant="body-sm" tone="muted" className="truncate">
              {run.routine}
            </Text>
            <Badge variant={getStateVariant(card.state)} size="small">
              {getStateLabel(card)}
            </Badge>
            <StageTrack
              label={`Stage ${card.stage + 1} of ${stageCount}`}
              segments={listTrackSegments(card, stageCount)}
              className="ml-auto"
            />
          </HStack>
        </Link>
      </VStack>
    </Box>
  );
}
