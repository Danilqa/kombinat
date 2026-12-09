import { Inbox } from 'lucide-react';
import { Link } from 'react-router';
import { Button, cn } from 'design-system';
import { Text } from 'design-system/primitives';
import { INBOX_PATH } from '@web-app/paths';
import { UnreadBadge } from '../unread-badge';

interface InboxIconLinkProps {
  pathname: string;
  unreadCount: number;
  className?: string;
}

export function InboxIconLink({ pathname, unreadCount, className }: InboxIconLinkProps) {
  const isActive = pathname.startsWith(INBOX_PATH);
  return (
    <Button
      asChild
      variant="tertiary"
      size="icon-medium"
      isActive={isActive}
      className={cn('relative mr-2', className)}
    >
      <Link to={INBOX_PATH} aria-current={isActive ? 'page' : undefined}>
        <Inbox aria-hidden="true" />
        <Text className="sr-only">Inbox</Text>
        {unreadCount > 0 && (
          <UnreadBadge count={unreadCount} max={99} className="absolute -top-1 left-4" />
        )}
      </Link>
    </Button>
  );
}
