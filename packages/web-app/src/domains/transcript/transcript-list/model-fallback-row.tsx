import { HStack, Text } from 'design-system/primitives';
import type { ModelFallbackItem } from 'domains/transcript/types';
import { getModelFallbackReasonLabel } from 'domains/transcript/utils';

interface ModelFallbackRowProps {
  item: ModelFallbackItem;
}

export function ModelFallbackRow({ item }: ModelFallbackRowProps) {
  const reason = getModelFallbackReasonLabel(item.reason);
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="warning">
        Switched model
      </Text>
      <Text font="mono" className="min-w-0 wrap-anywhere">
        {item.from} → <Text tone="fg">{item.to}</Text>
      </Text>
      {reason !== null && <Text>because {reason}</Text>}
    </HStack>
  );
}
