import { useId, useRef, useState, type TransitionEvent } from 'react';
import { flushSync } from 'react-dom';
import { Button, Card, Collapsible, ErrorState, checkPrefersReducedMotion } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { checkIsSameRun, formatRunKey } from 'domains/run/run-key';
import { orderFlowRunsByDecision } from 'domains/routine/flow-runs';
import { listFlowStages } from 'domains/routine/flows';
import type { Flow, FlowRun, RoutineSummary } from 'domains/routine/types';
import type { RunKey } from 'domains/run/types';
import { FlowRunRow } from './flow-run-row';
import { measureRoomBelow } from './measure-room-below';

const MAX_ROWS = 8;

function listFirstFlowRuns(ordered: FlowRun[], currentId: RunKey | null): FlowRun[] {
  const first = ordered.slice(0, MAX_ROWS);
  const current =
    currentId === null ? undefined : ordered.find(({ id }) => checkIsSameRun(id, currentId));
  return current === undefined || first.includes(current) ? first : [...first, current];
}

interface FlowRunsListProps {
  flow: Flow<RoutineSummary>;
  flowRuns: FlowRun[];
  currentId: RunKey | null;
  titleId: string;
}

// The runs past the first ones fold open below them, so the page below glides. Only those that
// reach the bottom of what the reader sees fold, and the rest join them out of view once they are
// open: a fold of them all would cross the screen in its first frame.
function FlowRunsList({ flow, flowRuns, currentId, titleId }: FlowRunsListProps) {
  const firstRef = useRef<HTMLUListElement>(null);
  const moreBarRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLUListElement>(null);
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [foldedCount, setFoldedCount] = useState<number | null>(null);
  const stageCount = listFlowStages(flow).length;
  const ordered = orderFlowRunsByDecision(flowRuns);
  const first = listFirstFlowRuns(ordered, currentId);
  const more = ordered.filter(flowRun => !first.includes(flowRun));

  function showAll() {
    const room = moreBarRef.current ? measureRoomBelow(moreBarRef.current) : 0;
    const rowHeight = firstRef.current?.lastElementChild?.getBoundingClientRect().height ?? 0;
    const rowCount = Math.ceil(room / Math.max(1, rowHeight));
    flushSync(() => {
      setIsShowingAll(true);
      setFoldedCount(checkPrefersReducedMotion() ? null : Math.max(1, rowCount));
    });
    moreRef.current?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }

  function showRest(event: TransitionEvent) {
    if (event.propertyName === 'grid-template-rows') setFoldedCount(null);
  }

  const renderRow = (flowRun: FlowRun) => (
    <FlowRunRow
      key={formatRunKey(flowRun.id)}
      flow={flow.start}
      flowRun={flowRun}
      stageCount={stageCount}
      isCurrent={currentId !== null && checkIsSameRun(flowRun.id, currentId)}
    />
  );

  if (flowRuns.length === 0) {
    return (
      <Text as="p" variant="body-sm" tone="muted" className="px-4 pt-1.5 pb-4">
        No runs have gone through this flow yet.
      </Text>
    );
  }
  return (
    <>
      <Box ref={firstRef} as="ul" aria-labelledby={titleId} divider="faint">
        {first.map(renderRow)}
      </Box>
      <Box onTransitionEnd={showRest}>
        <Collapsible.Fold isOpen={isShowingAll}>
          <Box
            ref={moreRef}
            as="ul"
            aria-labelledby={titleId}
            divider="faint"
            borderSide="top"
            border="faint"
          >
            {more.slice(0, foldedCount ?? more.length).map(renderRow)}
          </Box>
        </Collapsible.Fold>
      </Box>
      <Collapsible.Fold isOpen={!isShowingAll && more.length > 0}>
        <Box ref={moreBarRef} borderSide="top" border="faint" className="px-2 py-1.5">
          <Button variant="tertiary" size="small" onClick={showAll}>
            Show {more.length} more
          </Button>
        </Box>
      </Collapsible.Fold>
    </>
  );
}

interface FlowRunsProps {
  flow: Flow<RoutineSummary>;
  flowRuns: FlowRun[];
  error: Error | null;
  currentId?: RunKey | null;
}

export function FlowRuns({ flow, flowRuns, error, currentId = null }: FlowRunsProps) {
  const titleId = useId();
  const hasRuns = error === null;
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
      {hasRuns && (
        <FlowRunsList flow={flow} flowRuns={flowRuns} currentId={currentId} titleId={titleId} />
      )}
    </Card.Root>
  );
}
