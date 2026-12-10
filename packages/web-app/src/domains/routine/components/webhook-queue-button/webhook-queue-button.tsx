import { ListOrdered } from 'lucide-react';
import { useState } from 'react';
import { match } from 'ts-pattern';

import { Badge, Button, Icon, Popover, Spinner } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import { formatCount } from 'utils/number-format';
import { WebhookQueueList } from '@web-app/domains/webhook/components';
import { useRoutine } from '../../queries';

type WebhookQueueButtonLook = 'button' | 'chip';

interface RoutineLabelProps {
  routine: RoutineName;
}

function RoutineLabel({ routine }: RoutineLabelProps) {
  return <Text className="sr-only"> for {routine}</Text>;
}

interface WebhookQueueButtonProps {
  routine: RoutineName;
  count: number;
  look?: WebhookQueueButtonLook;
}

export function WebhookQueueButton({ routine, count, look = 'button' }: WebhookQueueButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { data, error } = useRoutine(routine, { isEnabled: isOpen });
  if (count === 0) return null;
  const shownCount = data?.queue.length ?? count;

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        {match(look)
          .with('button', () => (
            <Button variant="tertiary" size="small">
              <Icon icon={ListOrdered} size="sm" />
              {count} in queue
              <RoutineLabel routine={routine} />
            </Button>
          ))
          .with('chip', () => (
            <Badge asChild size="medium">
              <Box
                type="button"
                as="button"
                hoverTone="fg"
                hoverEffect="brighten"
                className="cursor-pointer transition-[color,filter]"
              >
                {count} queued
                <RoutineLabel routine={routine} />
              </Box>
            </Badge>
          ))
          .exhaustive()}
      </Popover.Trigger>
      {/* Portaled clicks still bubble to the row link. */}
      <Popover.Content
        align="end"
        aria-label={`Webhook queue of ${routine}`}
        isFlush
        className="w-96 max-w-screen-inset"
        onClick={event => event.stopPropagation()}
      >
        <Box borderSide="bottom" border="default" className="px-3 py-2.5">
          <Text as="div" weight="medium">
            {formatCount(shownCount, 'webhook')} in queue
          </Text>
        </Box>
        {error && (
          <Text role="alert" as="p" tone="negative" className="px-3 py-2.5">
            {error.message}
          </Text>
        )}
        {data === undefined && error === null && (
          <HStack as="p" tone="muted" align="center" gap="2" className="px-3 py-2.5">
            <Spinner />
            Loading…
          </HStack>
        )}
        <WebhookQueueList queue={data?.queue ?? []} />
      </Popover.Content>
    </Popover.Root>
  );
}
