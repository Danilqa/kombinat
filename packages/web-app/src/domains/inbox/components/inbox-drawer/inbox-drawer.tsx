import { Inbox } from 'lucide-react';
import { useOptimistic, useRef, useState, useTransition } from 'react';
import { useLocation } from 'react-router';
import { Button, Drawer, useIsPhone, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import { checkNeedsDecision } from 'domains/approval/labels';
import { groupInboxRuns } from 'domains/inbox/groups';
import { toInboxRunKey } from 'domains/inbox/unread-runs';
import { useApprovals } from '@web-app/domains/approval/queries';
import { INBOX_PATH } from '@web-app/paths';
import { useInbox, useMarkRunsRead } from '../../queries';
import { ApprovalSection } from './approval-section';
import { InboxDrawerHeader } from './inbox-drawer-header';
import { InboxSection } from './inbox-section';
import { formatInboxCount } from './inbox-count';
import { InboxStates } from './inbox-states';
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
        <InboxDrawerHeader
          count={count}
          countLabel={countLabel}
          hasRuns={runs.length > 0}
          onMarkAllRead={markAllRead}
        />
        <Drawer.Body>
          <InboxStates
            error={error}
            markReadError={markRead.error}
            isPending={isPending}
            isLoaded={data !== undefined}
            count={count}
            isLoadingApprovals={approvals.isPending}
          />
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
