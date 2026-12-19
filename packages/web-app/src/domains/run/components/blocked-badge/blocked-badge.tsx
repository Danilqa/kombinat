import { ShieldAlert } from 'lucide-react';
import { match } from 'ts-pattern';

import { Badge, Icon } from 'design-system';
import { Text } from 'design-system/primitives';
import { getBlockedLabel } from 'domains/run/blocked-actions';

interface BlockedBadgeProps {
  count: number;
  size?: 'small' | 'medium';
  className?: string;
}

export function BlockedBadge({ count, size = 'medium', className }: BlockedBadgeProps) {
  const label = getBlockedLabel(count);
  return (
    <Badge
      variant="warning"
      size={size}
      title="Actions that nobody was there to approve"
      className={className}
    >
      <Icon icon={ShieldAlert} size="xs" />
      {match(size)
        .with('small', () => (
          <>
            <Text aria-hidden="true">{count}</Text>
            <Text className="sr-only">{label}</Text>
          </>
        ))
        .with('medium', () => label)
        .exhaustive()}
    </Badge>
  );
}
