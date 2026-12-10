import { useId } from 'react';
import { Card, ErrorState, LoadingState } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { checkIsSameRun } from 'domains/run/run-key';
import { listFlowStages } from 'domains/routine/flows';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import type { RunKey } from 'domains/run/types';
import { FlowRunRow } from './flow-run-row';

const MAX_ROWS = 8;

function listShownFlowRuns(flowRuns: FlowRun[], currentId: RunKey | null): FlowRun[] {
  const shown = flowRuns.slice(0, MAX_ROWS);
  const current =
    currentId === null ? undefined : flowRuns.find(({ id }) => checkIsSameRun(id, currentId));
  return current === undefined || shown.includes(current) ? shown : [...shown, current];
}

interface FlowRunsListProps {
  flow: Flow<RoutineSummary>;
  flowRuns: FlowRun[];
  currentId: RunKey | null;
  titleId: string;
}

function FlowRunsList({ flow, flowRuns, currentId, titleId }: FlowRunsListProps) {
  const stageCount = listFlowStages(flow).length;
  if (flowRuns.length === 0) {
    return (
      <Text as="p" variant="body-sm" tone="muted" className="px-4 pt-1.5 pb-4">
        No runs have gone through this flow yet.
      </Text>
    );
  }
  return (
    <Box as="ul" aria-labelledby={titleId} divider="faint">
      {listShownFlowRuns(flowRuns, currentId).map(flowRun => (
        <FlowRunRow
          key={`${flowRun.id.routine}/${flowRun.id.id}`}
          flow={flow.start}
          flowRun={flowRun}
          stageCount={stageCount}
          isCurrent={currentId !== null && checkIsSameRun(flowRun.id, currentId)}
        />
      ))}
    </Box>
  );
}

interface FlowRunsProps {
  flow: Flow<RoutineSummary>;
  flowRuns: FlowRun[];
  error: Error | null;
  isPending: boolean;
  currentId?: RunKey | null;
}

export function FlowRuns({ flow, flowRuns, error, isPending, currentId = null }: FlowRunsProps) {
  const titleId = useId();
  const isReady = error === null && !isPending;
  return (
    <Card.Root>
      <HStack align="baseline" justify="between" gap="4" className="px-4 pt-4 pb-1.5">
        <Text id={titleId} as="h2" variant="eyebrow">
          Flow runs
        </Text>
        {isReady && (
          <Text variant="body-sm" tone="muted" isNumeric>
            {flowRuns.length}
          </Text>
        )}
      </HStack>
      {error && (
        <Box className="px-4 pt-1.5">
          <ErrorState message={error.message} />
        </Box>
      )}
      {error === null && isPending && <LoadingState />}
      {isReady && (
        <FlowRunsList flow={flow} flowRuns={flowRuns} currentId={currentId} titleId={titleId} />
      )}
    </Card.Root>
  );
}
