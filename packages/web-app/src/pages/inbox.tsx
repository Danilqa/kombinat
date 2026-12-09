import { CheckCheck } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { groupInboxRuns } from 'domains/inbox/groups';
import { toInboxRunKey } from 'domains/inbox/unread-runs';
import { InboxSection } from '@web-app/domains/inbox/components';
import { useInbox, useMarkRunsRead } from '@web-app/domains/inbox/queries';
import { DocumentTitle } from '@web-app/layout';

export function InboxPage() {
  const { data, error, isPending } = useInbox({ isPolling: true });
  const markRead = useMarkRunsRead();
  const runs = data?.runs ?? [];

  return (
    <Box>
      <DocumentTitle title="Inbox" />
      <PageHeader.Root
        title="Inbox"
        aside={
          runs.length > 0 && (
            <HStack align="center" gap="3">
              <PageHeader.Aside>{runs.length} unread</PageHeader.Aside>
              {/* Only the runs on screen, so a run that ends meanwhile stays unread. */}
              <Button
                variant="secondary"
                size="small"
                tapArea="around"
                disabled={markRead.isPending}
                onClick={() => markRead.mutate(runs.map(toInboxRunKey))}
              >
                <CheckCheck aria-hidden="true" />
                Mark all as read
              </Button>
            </HStack>
          )
        }
      />
      {error && <ErrorState message={error.message} />}
      {markRead.error && <ErrorState message={markRead.error.message} />}
      {isPending && <LoadingState />}
      {data &&
        (runs.length === 0 ? (
          <Card.Root>
            <EmptyState>You are all caught up. New runs show up here when they finish.</EmptyState>
          </Card.Root>
        ) : (
          <Box className="space-y-8">
            {groupInboxRuns(runs).map(section => (
              <InboxSection key={section.group} section={section} />
            ))}
          </Box>
        ))}
    </Box>
  );
}
