import { HStack, Text } from 'design-system/primitives';
import type { RetryItem } from 'domains/transcript/types';
import { getRetryNextLabel, getRetryStopLabel } from 'domains/transcript/utils';

interface RetryRowProps {
  item: RetryItem;
}

export function RetryRow({ item }: RetryRowProps) {
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="info" className="min-w-0 wrap-anywhere">
        {getRetryStopLabel(item)}
      </Text>
      <Text isNumeric>{getRetryNextLabel(item)}</Text>
    </HStack>
  );
}
