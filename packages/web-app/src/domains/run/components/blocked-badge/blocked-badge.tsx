import { ShieldAlert } from 'lucide-react';

import { Badge, Icon } from 'design-system';
import { getBlockedLabel } from 'domains/run/blocked-actions';

interface BlockedBadgeProps {
  count: number;
  className?: string;
}

export function BlockedBadge({ count, className }: BlockedBadgeProps) {
  return (
    <Badge
      variant="warning"
      size="medium"
      title="Actions that nobody was there to approve"
      className={className}
    >
      <Icon icon={ShieldAlert} size="xs" />
      {getBlockedLabel(count)}
    </Badge>
  );
}
