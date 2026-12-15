import { History } from 'lucide-react';
import { Command, useLiveText, Icon } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { RunRecord } from 'domains/run/types';
import { formatRelativeCompact } from 'utils/date-time';
import { RunStatusBadge } from '../run-status-badge';

interface RunCommandItemProps {
  run: RunRecord;
  value: string;
  excerpt: string | null;
  onSelect: () => void;
}

export function RunCommandItem({ run, value, excerpt, onSelect }: RunCommandItemProps) {
  const startedAgo = useLiveText(now => formatRelativeCompact(run.startedAt, now));
  return (
    <Command.Item value={value} onSelect={onSelect}>
      <Icon icon={History} size="md" />
      <Text className="min-w-0 flex-1">
        <HStack as="span" align="baseline" gap="2">
          <Text weight="medium" tone="fg" className="max-w-3/5 shrink-0 truncate">
            {run.routine}
          </Text>
          <Text
            font="mono"
            variant="body-sm"
            tone="muted"
            className="min-w-0 truncate max-sm:hidden"
          >
            {run.id}
          </Text>
        </HStack>
        {excerpt !== null && (
          <Text variant="body-sm" tone="muted" className="block truncate">
            {excerpt}
          </Text>
        )}
      </Text>
      <Text variant="body-sm" tone="muted" isNumeric className="shrink-0 max-sm:hidden">
        {startedAgo}
      </Text>
      <RunStatusBadge run={run} />
    </Command.Item>
  );
}
