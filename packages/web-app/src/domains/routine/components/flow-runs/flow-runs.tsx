import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button, Card, ErrorState, LoadingState } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { checkIsSameRun, formatRunKey } from 'domains/run/run-key';
import { orderFlowRunsByDecision } from 'domains/routine/flow-runs';
import { listFlowStages } from 'domains/routine/flows';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import type { RunKey } from 'domains/run/types';
import { FlowRunRow } from './flow-run-row';

const MAX_ROWS = 8;

function listShownFlowRuns(
  flowRuns: FlowRun[],
  currentId: RunKey | null,
  isShowingAll: boolean,
): FlowRun[] {
  const ordered = orderFlowRunsByDecision(flowRuns);
  if (isShowingAll) return ordered;
  const shown = ordered.slice(0, MAX_ROWS);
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
  const listRef = useRef<HTMLUListElement>(null);
  const [isShowingAll, setIsShowingAll] = useState(false);
  const stageCount = listFlowStages(flow).length;
  const shown = listShownFlowRuns(flowRuns, currentId, isShowingAll);

  function showAll() {
    const firstHidden = orderFlowRunsByDecision(flowRuns).find(flowRun => !shown.includes(flowRun));
    flushSync(() => setIsShowingAll(true));
    if (firstHidden === undefined) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-flow-run="${formatRunKey(firstHidden.id)}"] a`)
      ?.focus();
  }

  if (flowRuns.length === 0) {
    return (
      <Text as="p" variant="body-sm" tone="muted" className="px-4 pt-1.5 pb-4">
        No runs have gone through this flow yet.
      </Text>
    );
  }
  return (
    <>
      <Box ref={listRef} as="ul" aria-labelledby={titleId} divider="faint">
        {shown.map(flowRun => (
          <FlowRunRow
            key={`${flowRun.id.routine}/${flowRun.id.id}`}
            flow={flow.start}
            flowRun={flowRun}
            stageCount={stageCount}
            isCurrent={currentId !== null && checkIsSameRun(flowRun.id, currentId)}
          />
        ))}
      </Box>
      {shown.length < flowRuns.length && (
        <Box borderSide="top" border="faint" className="px-2 py-1.5">
          <Button variant="tertiary" size="small" onClick={showAll}>
            Show {flowRuns.length - shown.length} more
          </Button>
        </Box>
      )}
    </>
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
  const hasRuns = !isPending && error === null;
  return (
    <Card.Root>
      <HStack align="baseline" justify="between" gap="4" className="px-4 pt-4 pb-1.5">
        <Text id={titleId} as="h2" variant="eyebrow">
          Flow runs
        </Text>
        {hasRuns && (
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
      {hasRuns && (
        <FlowRunsList flow={flow} flowRuns={flowRuns} currentId={currentId} titleId={titleId} />
      )}
    </Card.Root>
  );
}
