import type { Ref } from 'react';
import { X } from 'lucide-react';
import { match } from 'ts-pattern';
import { Badge, Button, RelativeTime, Icon } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { getTriggerLabel } from 'domains/run/status';
import type { QueueEntry, RunTrigger } from 'domains/run/types';
import { getQueuePositionLabel } from 'domains/webhook/utils';
import { formatBytes } from 'utils/number-format';
import { useTransitionMutation } from '@web-app/hooks';
import { useCancelQueuedRun } from '../../queries';

function getTriggerVariant(trigger: RunTrigger) {
  return match(trigger)
    .with('webhook', () => 'info' as const)
    .with('poll', () => 'warning' as const)
    .otherwise(() => 'neutral' as const);
}

interface QueueRowProps {
  routine: RoutineName;
  entry: QueueEntry;
  index: number;
  removeButtonRef: Ref<HTMLButtonElement>;
  onRemoved: (id: RunId) => void;
}

export function QueueRow({ routine, entry, index, removeButtonRef, onRemoved }: QueueRowProps) {
  const remove = useTransitionMutation(useCancelQueuedRun(routine, onRemoved));
  return (
    <Box as="li" className="space-y-1.5 px-4 py-3">
      <HStack align="center" justify="between" gap="3">
        <HStack align="center" gap="2" className="min-w-0">
          <Text tone="muted" isNumeric className="w-10 shrink-0">
            {getQueuePositionLabel(index)}
          </Text>
          <Badge size="small" variant={getTriggerVariant(entry.trigger)}>
            {getTriggerLabel(entry.trigger)}
          </Badge>
          <Text tone="muted" className="truncate">
            queued <RelativeTime iso={entry.queuedAt} />
          </Text>
        </HStack>
        <HStack align="center" gap="2" className="shrink-0">
          {entry.bytes !== null && (
            <Text tone="muted" isNumeric className="max-sm:hidden">
              {formatBytes(entry.bytes)}
            </Text>
          )}
          <Button
            ref={removeButtonRef}
            variant="tertiary"
            size="icon-small"
            aria-label={`Remove queued run ${index + 1}`}
            aria-disabled={remove.isPending || undefined}
            onClick={() => remove.mutate(entry.id)}
          >
            <Icon icon={X} size="sm" />
          </Button>
        </HStack>
      </HStack>
      {entry.preview === '' && (
        <Text as="p" variant="body-sm" tone="muted" className="pl-12">
          Empty body
        </Text>
      )}
      {entry.preview !== null && entry.preview !== '' && (
        <Text
          as="pre"
          font="mono"
          variant="caption"
          tone="secondary"
          className="line-clamp-2 pl-12 break-all whitespace-pre-wrap"
        >
          {entry.preview}
        </Text>
      )}
      {remove.error && (
        <Text as="p" role="alert" variant="body-sm" tone="negative" className="pl-12">
          {remove.error.message}
        </Text>
      )}
    </Box>
  );
}
