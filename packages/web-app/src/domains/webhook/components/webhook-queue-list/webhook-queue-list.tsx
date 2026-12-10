import { RelativeTime } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { QueuedWebhook } from 'domains/webhook/types';
import { getQueuePositionLabel } from 'domains/webhook/utils';
import { formatBytes } from 'utils/number-format';

interface WebhookQueueListProps {
  queue: QueuedWebhook[];
}

export function WebhookQueueList({ queue }: WebhookQueueListProps) {
  return (
    <Box as="ol" divider="faint" className="max-h-80 overflow-y-auto">
      {queue.map((webhook, index) => (
        <Box key={webhook.runId} as="li" className="space-y-1 px-3 py-2.5">
          <HStack tone="muted" align="center" justify="between" gap="3">
            <Text>
              {getQueuePositionLabel(index)} · queued <RelativeTime iso={webhook.queuedAt} />
            </Text>
            <Text isNumeric>{formatBytes(webhook.bytes)}</Text>
          </HStack>
          {webhook.preview === '' ? (
            <Text as="p" tone="muted">
              Empty body
            </Text>
          ) : (
            <Text
              as="pre"
              font="mono"
              variant="caption"
              tone="fg"
              className="line-clamp-3 break-all whitespace-pre-wrap"
            >
              {webhook.preview}
            </Text>
          )}
        </Box>
      ))}
    </Box>
  );
}
