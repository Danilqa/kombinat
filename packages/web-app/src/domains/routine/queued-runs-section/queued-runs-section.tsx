import type { RefObject } from 'react';
import { X } from 'lucide-react';
import { Button, Card, SectionHeader } from 'design-system';
import { Box, Text, HStack } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { QueuedRun } from 'domains/run/types';
import { useCancelQueuedRuns } from '../queries';

function getQueuedRunsNote(maxParallel: number): string {
  return maxParallel === 1
    ? 'They start one after another, as each run ends.'
    : `They start as runs end, up to ${maxParallel} at once.`;
}

interface QueuedRunsSectionProps {
  routine: RoutineName;
  queuedRuns: QueuedRun[];
  runNowRef: RefObject<HTMLButtonElement | null>;
}

export function QueuedRunsSection({ routine, queuedRuns, runNowRef }: QueuedRunsSectionProps) {
  // The section unmounts, so the focus moves on before it would drop to the page.
  const cancel = useCancelQueuedRuns(routine, () => runNowRef.current?.focus());
  const [first] = queuedRuns;
  if (first === undefined) return null;
  const count = queuedRuns.length;
  return (
    <Box as="section">
      <SectionHeader.Root
        aside={
          <SectionHeader.Aside>
            {count} {count === 1 ? 'run' : 'runs'}
          </SectionHeader.Aside>
        }
      >
        Queued
      </SectionHeader.Root>
      <Card.Root>
        <HStack align="center" justify="between" gap="3" className="min-h-11 px-4 py-1.5">
          <Text as="p" variant="body-sm" tone="secondary" className="min-w-0">
            {getQueuedRunsNote(first.maxParallel)}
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
            Cancel
            <Text className="sr-only"> the queued runs</Text>
          </Button>
        </HStack>
        {cancel.error && (
          <Box
            role="alert"
            as="p"
            borderSide="top"
            border="default"
            variant="body-sm"
            tone="negative"
            className="px-4 py-2.5"
          >
            {cancel.error.message}
          </Box>
        )}
      </Card.Root>
    </Box>
  );
}
