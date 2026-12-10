import { useId } from 'react';
import { Card, ErrorState, LoadingState } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { Approval } from 'domains/approval/types';
import { listFlowCards } from 'domains/routine/flow-cards';
import { listFlowStages } from 'domains/routine/flows';
import type { Flow, FlowCard, RoutineSummary } from 'domains/routine/types';
import type { RoutinesRunsQuery } from '../../queries';
import { FlowRunRow } from './flow-run-row';

const MAX_CARDS = 8;

interface FlowRunsListProps {
  cards: FlowCard[];
  stageCount: number;
  titleId: string;
}

function FlowRunsList({ cards, stageCount, titleId }: FlowRunsListProps) {
  if (cards.length === 0) {
    return (
      <Text as="p" variant="body-sm" tone="muted" className="px-4 pt-1.5 pb-4">
        No runs have gone through this flow yet.
      </Text>
    );
  }
  return (
    <Box as="ul" aria-labelledby={titleId} divider="faint">
      {cards.map(card => (
        <FlowRunRow
          key={`${card.start.routine}/${card.start.id}`}
          card={card}
          stageCount={stageCount}
        />
      ))}
    </Box>
  );
}

interface FlowRunsProps {
  flow: Flow<RoutineSummary>;
  runs: RoutinesRunsQuery;
  approvals: Approval[];
}

export function FlowRuns({ flow, runs, approvals }: FlowRunsProps) {
  const titleId = useId();
  const cards = listFlowCards(flow, runs.runs, approvals).slice(0, MAX_CARDS);
  const isReady = runs.error === null && !runs.isPending;
  return (
    <Card.Root>
      <HStack align="baseline" justify="between" gap="4" className="px-4 pt-4 pb-1.5">
        <Text id={titleId} as="h3" variant="eyebrow">
          Recent
        </Text>
        {isReady && (
          <Text variant="body-sm" tone="muted" isNumeric>
            {cards.length}
          </Text>
        )}
      </HStack>
      {runs.error && (
        <Box className="px-4 pt-1.5">
          <ErrorState message={runs.error.message} />
        </Box>
      )}
      {runs.error === null && runs.isPending && <LoadingState />}
      {isReady && (
        <FlowRunsList cards={cards} stageCount={listFlowStages(flow).length} titleId={titleId} />
      )}
    </Card.Root>
  );
}
