import { HStack, Text } from 'design-system/primitives';
import { getUsageLimitLabel } from 'domains/agent/plan-usage';
import type { UsageLimitItem } from 'domains/transcript/types';
import { getUsageLimitPauseLabel } from 'domains/transcript/utils';

interface UsageLimitRowProps {
  item: UsageLimitItem;
}

export function UsageLimitRow({ item }: UsageLimitRowProps) {
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="info">
        Paused at the {getUsageLimitLabel(item.limit)}
      </Text>
      <Text isNumeric>{getUsageLimitPauseLabel(item)}</Text>
    </HStack>
  );
}
