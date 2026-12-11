import { useRef, type RefObject } from 'react';
import { X } from 'lucide-react';
import { Button, Card, EmptyState } from 'design-system';
import { Box, Text, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { getQueuePaceLabel } from 'domains/routine/utils';
import type { RunId } from 'domains/run/ids';
import type { QueueEntry } from 'domains/run/types';
import { useTransitionMutation } from '@web-app/hooks';
import { useCancelQueuedRuns } from '../../queries';
import { QueueRow } from './queue-row';

interface RoutineQueueProps {
  routine: RoutineName;
  queue: QueueEntry[];
  runNowRef: RefObject<HTMLButtonElement | null>;
}

export function RoutineQueue({ routine, queue, runNowRef }: RoutineQueueProps) {
  const removeButtons = useRef(new Map<RunId, HTMLButtonElement>());
  // The list empties, so the focus moves on before it would drop to the page.
  const cancel = useTransitionMutation(
    useCancelQueuedRuns(routine, () => runNowRef.current?.focus()),
  );

  // The removed row unmounts, so the focus moves on before it would drop to the page.
  function moveFocusFrom(id: RunId) {
    if (document.activeElement !== removeButtons.current.get(id)) return;
    const index = queue.findIndex(entry => entry.id === id);
    const rest = queue.filter(entry => entry.id !== id);
    const next = rest[Math.min(index, rest.length - 1)];
    (next === undefined ? runNowRef.current : removeButtons.current.get(next.id))?.focus();
  }

  if (queue.length === 0) {
    return (
      <Card.Root>
        <EmptyState>
          Nothing waits. A webhook, a polled item or a scheduled time that comes while the routine
          runs waits here.
        </EmptyState>
      </Card.Root>
    );
  }
  return (
    <Card.Root>
      <HStack
        align="center"
        justify="between"
        gap="3"
        borderSide="bottom"
        border="default"
        className="min-h-11 px-4 py-1.5"
      >
        <Text as="p" variant="body-sm" tone="secondary" className="min-w-0">
          {getQueuePaceLabel(queue.length)}
        </Text>
        <Button
          variant="tertiary"
          size="small"
          phoneSize="large"
          className="shrink-0"
          aria-disabled={cancel.isPending || undefined}
          onClick={() => {
            if (!cancel.isPending) cancel.mutate();
          }}
        >
          <X aria-hidden="true" />
          Cancel all
          <Text className="sr-only"> the queued runs</Text>
        </Button>
      </HStack>
      {cancel.error && (
        <Box
          role="alert"
          as="p"
          borderSide="bottom"
          border="default"
          variant="body-sm"
          tone="negative"
          className="px-4 py-2.5"
        >
          {cancel.error.message}
        </Box>
      )}
      <Box as="ol" divider="faint">
        {queue.map((entry, index) => (
          <QueueRow
            key={entry.id}
            routine={routine}
            entry={entry}
            index={index}
            removeButtonRef={button => {
              if (button !== null) removeButtons.current.set(entry.id, button);
              return () => {
                removeButtons.current.delete(entry.id);
              };
            }}
            onRemoved={moveFocusFrom}
          />
        ))}
      </Box>
    </Card.Root>
  );
}
