import { RelativeTime } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { RunRecord } from 'domains/run/types';
import { BlockedBadge } from '../blocked-badge';
import { RunStatusBadge } from '../run-status-badge';

interface RunRowTitleProps {
  run: RunRecord;
  hasStatusBadge: boolean;
  hasDot: boolean;
  blockedCount: number;
  isNarrow: boolean;
}

export function RunRowTitle({
  run,
  hasStatusBadge,
  hasDot,
  blockedCount,
  isNarrow,
}: RunRowTitleProps) {
  return (
    <HStack as="span" align="center" gap="2" className="min-w-0">
      <Text variant="body" weight="medium" tone="fg" className="truncate">
        {run.routine}
      </Text>
      {hasStatusBadge && <RunStatusBadge run={run} isSubtle={hasDot} />}
      {blockedCount > 0 && !isNarrow && (
        <BlockedBadge count={blockedCount} className="max-sm:hidden" />
      )}
      <Text variant="body-sm" tone="muted" className="ml-auto shrink-0 pl-2">
        <RelativeTime iso={run.endedAt ?? run.startedAt} />
      </Text>
    </HStack>
  );
}
