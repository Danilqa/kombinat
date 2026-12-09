import { isMatching } from 'ts-pattern';
import { Box, Text, VStack } from 'design-system/primitives';
import type { MessageItem } from 'domains/transcript/types';
import { getMessageLabel } from 'domains/transcript/utils';

interface MessageRowProps {
  item: MessageItem;
}

export function MessageRow({ item }: MessageRowProps) {
  const label = getMessageLabel(item);
  return (
    <VStack align="end" gap="1.5" className="pt-6">
      {label !== null && (
        <Text as="p" variant="caption" tone="muted">
          {label}
        </Text>
      )}
      <Box
        as="p"
        radius="bubble"
        borderSide="all"
        border={item.isQueued ? 'strong' : 'transparent'}
        isDashed={item.isQueued}
        surface={item.isQueued ? 'transparent' : 'overlay'}
        variant="body"
        tone={item.isQueued ? 'secondary' : 'fg'}
        className="max-w-bubble px-4 py-2.5 wrap-anywhere whitespace-pre-wrap"
      >
        {isMatching({ source: 'dashboard' }, item) && <Text className="sr-only">You wrote: </Text>}
        {item.text}
      </Box>
    </VStack>
  );
}
