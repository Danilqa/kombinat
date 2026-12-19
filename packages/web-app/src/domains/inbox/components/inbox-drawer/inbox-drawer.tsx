import { CheckCheck, Inbox } from 'lucide-react';
import { useOptimistic, useRef, useState, useTransition } from 'react';
import { useLocation } from 'react-router';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingState,
  useIsPhone,
  Icon,
  Tooltip,
} from 'design-system';
import { Box, HStack, Text, VStack } from 'design-system/primitives';
import { checkNeedsDecision } from 'domains/approval/labels';
import { groupInboxRuns } from 'domains/inbox/groups';
import { toInboxRunKey } from 'domains/inbox/unread-runs';
import { useApprovals } from '@web-app/domains/approval/queries';
import { INBOX_PATH } from '@web-app/paths';
import { useInbox, useMarkRunsRead } from '../../queries';
import { ApprovalSection } from './approval-section';
import { InboxSection } from './inbox-section';
import { formatInboxCount } from './inbox-count';
import { UnreadBadge } from './unread-badge';

export function InboxDrawer() {
  const { pathname } = useLocation();
  const { data, error, isPending } = useInbox({ isPolling: true });
  const markRead = useMarkRunsRead();
  const [, startMarkingRead] = useTransition();
  const [runs, setRuns] = useOptimistic(data?.runs ?? []);
  const contentRef = useRef<HTMLDivElement>(null);
  const isPhone = useIsPhone();
  const [isOpen, setIsOpen] = useState(false);
  const approvals = useApprovals({ isPolling: true });
  const waitingApprovals = (approvals.data ?? []).filter(checkNeedsDecision);
  const count = runs.length + waitingApprovals.length;
  const countLabel = formatInboxCount(runs.length, waitingApprovals.length);
  if (pathname === INBOX_PATH && !isOpen) setIsOpen(true);

  function closeOnPhone() {
    if (isPhone) setIsOpen(false);
  }

  function markAllRead() {
    const keys = runs.map(toInboxRunKey);
    contentRef.current?.focus();
    startMarkingRead(async () => {
      setRuns([]);
      await markRead.mutateAsync(keys).catch(() => undefined);
    });
  }

  return (
    <Drawer.Root variant="push" open={isOpen} onOpenChange={setIsOpen} modal={isPhone}>
      <Drawer.Trigger asChild>
        <Button variant="tertiary" size="icon-medium" isActive={isOpen} className="relative">
          <Icon icon={Inbox} size="sm" />
          <Text className="sr-only">Inbox</Text>
          {count > 0 && (
            <UnreadBadge count={count} label={countLabel} className="absolute -top-1 left-3" />
          )}
        </Button>
      </Drawer.Trigger>
      <Drawer.Content ref={contentRef}>
        <Drawer.Header>
          <HStack align="center" gap="2" className="mr-auto min-w-0">
            <Drawer.Title>Inbox</Drawer.Title>
            {count > 0 && (
              <Badge size="small">
                <Text aria-hidden="true">{count}</Text>
                <Text className="sr-only">{countLabel}</Text>
              </Badge>
            )}
          </HStack>
          {runs.length > 0 && (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <Button
                  variant="soft"
                  size="icon-medium"
                  tapArea="around"
                  aria-label="Mark all as read"
                  onClick={markAllRead}
                >
                  <Icon icon={CheckCheck} size="sm" />
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>Mark all as read</Tooltip.Content>
            </Tooltip.Root>
          )}
          <Drawer.Close />
        </Drawer.Header>
        <Drawer.Body>
          <Box className="px-4 pt-4 empty:hidden">
            {error && <ErrorState message={error.message} />}
            {markRead.error && <ErrorState message={markRead.error.message} />}
          </Box>
          <VStack justify="center" className="min-h-full px-8 empty:hidden">
            {isPending && <LoadingState />}
            {data && count === 0 && !approvals.isPending && (
              <EmptyState>
                You are all caught up. New runs show up here when they finish.
              </EmptyState>
            )}
          </VStack>
          {waitingApprovals.length > 0 && (
            <ApprovalSection approvals={waitingApprovals} onApprovalClick={closeOnPhone} />
          )}
          {groupInboxRuns(runs).map(section => (
            <InboxSection key={section.group} section={section} onRunClick={closeOnPhone} />
          ))}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}
