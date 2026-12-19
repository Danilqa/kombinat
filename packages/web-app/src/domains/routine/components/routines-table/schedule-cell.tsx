import { Webhook } from 'lucide-react';
import { Icon, Tooltip } from 'design-system';
import { Text } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import { checkHasWebhookOrPoll, getWebhookOrPollLabel } from 'domains/routine/utils';

interface ScheduleCellProps {
  routine: RoutineSummary;
}

export function ScheduleCell({ routine }: ScheduleCellProps) {
  const webhookLabel = getWebhookOrPollLabel(routine);
  return (
    <Text as="div" tone="fg">
      {routine.schedule ? (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Text>{routine.scheduleHuman}</Text>
          </Tooltip.Trigger>
          <Tooltip.Content isMono>{routine.schedule}</Tooltip.Content>
        </Tooltip.Root>
      ) : (
        routine.scheduleHuman
      )}
      {checkHasWebhookOrPoll(routine) && (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Text
              role="img"
              aria-label={webhookLabel}
              tone="muted"
              groupHoverTone="fg"
              className="ml-1.5 inline-flex cursor-default align-icon"
            >
              <Icon icon={Webhook} size="sm" />
            </Text>
          </Tooltip.Trigger>
          <Tooltip.Content>{webhookLabel}</Tooltip.Content>
        </Tooltip.Root>
      )}
    </Text>
  );
}
