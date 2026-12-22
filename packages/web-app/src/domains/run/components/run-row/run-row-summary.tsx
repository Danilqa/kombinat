import { cn } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import { BlockedBadge } from '../blocked-badge';

interface RunRowSummaryProps {
  summary: string;
  blockedCount: number;
  hasDot: boolean;
  isNarrow: boolean;
}

export function RunRowSummary({ summary, blockedCount, hasDot, isNarrow }: RunRowSummaryProps) {
  const hasBlocked = blockedCount > 0;
  if (!summary && !hasBlocked) return null;
  return (
    <HStack as="span" align="center" gap="2" className={cn('min-w-0', hasDot && 'col-start-2')}>
      {hasBlocked && <BlockedBadge count={blockedCount} className={cn(!isNarrow && 'sm:hidden')} />}
      {summary && (
        <Text variant="body-sm" tone="secondary" className="truncate" title={summary}>
          {summary}
        </Text>
      )}
    </HStack>
  );
}
