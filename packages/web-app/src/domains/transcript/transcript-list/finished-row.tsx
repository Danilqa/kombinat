import { CircleCheck } from 'lucide-react';
import { Icon } from 'design-system';
import { HStack, Text } from 'design-system/primitives';
import type { ResultItem } from 'domains/transcript/types';
import { getTranscriptResultLabel, getTurnsLabel } from 'domains/transcript/utils';
import { formatDuration } from 'utils/date-time';

interface FinishedRowProps {
  item: ResultItem;
}

export function FinishedRow({ item }: FinishedRowProps) {
  return (
    <HStack
      variant="body-sm"
      tone="muted"
      isWrapping
      align="center"
      className="gap-x-2 gap-y-1 py-1"
    >
      <Icon
        icon={CircleCheck}
        size="sm"
        tone="positive"
        className="shrink-0 animate-in duration-lg ease-out-quint zoom-in-50 fade-in"
      />
      <Text tone="secondary">{getTranscriptResultLabel(false)}</Text>
      <Text aria-hidden="true" tone="faint">
        ·
      </Text>
      <Text isNumeric>
        {item.numTurns ?? '-'} {getTurnsLabel(item.numTurns)}
      </Text>
      <Text aria-hidden="true" tone="faint">
        ·
      </Text>
      <Text isNumeric>{formatDuration(item.durationMs)}</Text>
    </HStack>
  );
}
