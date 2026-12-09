import { Box, HStack, RelativeTime, Text } from 'design-system';
import type { QueuedWebhook } from 'domains/webhook/types';
import { formatPayloadSize, getQueuePositionLabel } from 'domains/webhook/utils';

interface WebhookQueueListProps {
  queue: QueuedWebhook[];
}

export function WebhookQueueList({ queue }: WebhookQueueListProps) {
  return (
    <Box as="ol" divider="faint" className="max-h-80 overflow-y-auto">
      {queue.map((webhook, index) => (
        <li key={webhook.runId} className="space-y-1 px-3 py-2.5">
          <HStack tone="muted" align="center" justify="between" gap="3">
            <span>
              {getQueuePositionLabel(index)} · queued <RelativeTime iso={webhook.queuedAt} />
            </span>
            <Text isNumeric>{formatPayloadSize(webhook.bytes)}</Text>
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
        </li>
      ))}
    </Box>
  );
}
