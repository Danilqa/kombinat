import { CheckCheck } from 'lucide-react';
import { Badge, Button, Drawer, Icon } from 'design-system';
import { HStack, Text } from 'design-system/primitives';

interface InboxDrawerHeaderProps {
  count: number;
  countLabel: string;
  hasRuns: boolean;
  onMarkAllRead: () => void;
}

export function InboxDrawerHeader({
  count,
  countLabel,
  hasRuns,
  onMarkAllRead,
}: InboxDrawerHeaderProps) {
  return (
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
      {hasRuns && (
        <Button
          variant="soft"
          size="medium"
          phoneSize="medium"
          tapArea="around"
          onClick={onMarkAllRead}
        >
          <Icon icon={CheckCheck} size="sm" />
          Mark as read
        </Button>
      )}
      <Drawer.Close />
    </Drawer.Header>
  );
}
