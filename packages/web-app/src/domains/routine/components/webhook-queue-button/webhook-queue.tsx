import type { ReactNode } from 'react';
import { Spinner } from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { QueuedWebhook } from 'domains/webhook/types';
import { formatCount } from 'utils/number-format';
import { WebhookQueueList } from '@web-app/domains/webhook/components';
import { QueryBoundary } from '@web-app/query-boundary';
import { useRoutine } from '../../queries';

interface WebhookQueueFrameProps {
  count: number;
  queue: QueuedWebhook[];
  children: ReactNode;
}

function WebhookQueueFrame({ count, queue, children }: WebhookQueueFrameProps) {
  return (
    <>
      <Box borderSide="bottom" border="default" className="px-3 py-2.5">
        <Text as="div" weight="medium">
          {formatCount(count, 'webhook')} in queue
        </Text>
      </Box>
      {children}
      <WebhookQueueList queue={queue} />
    </>
  );
}

interface QueueErrorProps {
  message: string;
}

function QueueError({ message }: QueueErrorProps) {
  return (
    <Text role="alert" as="p" tone="negative" className="px-3 py-2.5">
      {message}
    </Text>
  );
}

interface LoadedWebhookQueueProps {
  routine: RoutineName;
}

function LoadedWebhookQueue({ routine }: LoadedWebhookQueueProps) {
  const { data, error } = useRoutine(routine);
  return (
    <WebhookQueueFrame count={data.queue.length} queue={data.queue}>
      {error && <QueueError message={error.message} />}
    </WebhookQueueFrame>
  );
}

interface WebhookQueueProps extends LoadedWebhookQueueProps {
  count: number;
}

export function WebhookQueue({ routine, count }: WebhookQueueProps) {
  return (
    <QueryBoundary
      fallback={
        <WebhookQueueFrame count={count} queue={[]}>
          <HStack as="p" tone="muted" align="center" gap="2" className="px-3 py-2.5">
            <Spinner />
            Loading…
          </HStack>
        </WebhookQueueFrame>
      }
      renderError={error => (
        <WebhookQueueFrame count={count} queue={[]}>
          <QueueError message={error.message} />
        </WebhookQueueFrame>
      )}
    >
      <LoadedWebhookQueue routine={routine} />
    </QueryBoundary>
  );
}
