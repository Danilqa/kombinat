import { X } from 'lucide-react';
import { Icon } from 'design-system';
import { Grid, HStack, Text } from 'design-system/primitives';
import type { ResultItem } from 'domains/transcript/types';
import { getTranscriptResultLabel, getTurnsLabel } from 'domains/transcript/utils';
import { formatDuration } from 'utils/date-time';

interface FailedRowProps {
  item: ResultItem;
}

export function FailedRow({ item }: FailedRowProps) {
  return (
    <HStack
      radius="lg"
      surface="negative-soft"
      variant="body"
      tone="secondary"
      isWrapping
      align="center"
      className="gap-x-4 gap-y-1 px-4 py-3"
    >
      <HStack as="span" weight="medium" tone="negative" align="center" gap="2">
        <Grid
          as="span"
          radius="full"
          surface="negative"
          tone="page"
          className="size-4 animate-in place-items-center duration-lg ease-out-quint zoom-in-50 fade-in"
        >
          <Icon icon={X} size="2xs" weight="bold" />
        </Grid>
        {getTranscriptResultLabel(true)}
      </HStack>
      <Text isNumeric>
        <Text weight="medium" tone="fg">
          {item.numTurns ?? '-'}
        </Text>{' '}
        {getTurnsLabel(item.numTurns)}
      </Text>
      <Text weight="medium" tone="fg" isNumeric>
        {formatDuration(item.durationMs)}
      </Text>
    </HStack>
  );
}
