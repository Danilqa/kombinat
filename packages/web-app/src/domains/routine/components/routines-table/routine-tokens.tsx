import { Text } from 'design-system/primitives';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { TokenUsage } from 'domains/run/types';

interface RoutineTokensProps {
  usage: TokenUsage;
  maxTotal: number;
}

// A line under the name, since the table has no room for another column beside Run now.
export function RoutineTokens({ usage, maxTotal }: RoutineTokensProps) {
  const total = getTokenTotal(usage.counts);
  const isTop = total > 0 && total === maxTotal;
  return (
    <Text as="div" variant="body-sm" tone="muted" groupHoverTone="fg" isNumeric>
      <Text tone={isTop ? 'warning' : undefined}>{formatTokens(total)}</Text> tokens in 7 days
      {isTop && <Text className="sr-only">, the most of all routines</Text>}
    </Text>
  );
}
