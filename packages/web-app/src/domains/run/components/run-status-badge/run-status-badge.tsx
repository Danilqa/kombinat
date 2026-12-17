import { useState } from 'react';
import { isMatching, match } from 'ts-pattern';

import { Badge, PingingStatusDot, cn } from 'design-system';
import { Text } from 'design-system/primitives';
import { getRunStatusLabel, getShownRunStatus } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { getRunStatusTone } from '../run-status-tone';

type RunStatusBadgeSize = 'small' | 'medium';

interface RunStatusBadgeProps {
  run: Pick<RunRecord, 'status' | 'replyPid'>;
  isSubtle?: boolean;
  size?: RunStatusBadgeSize;
}

export function RunStatusBadge({ run, isSubtle = false, size = 'medium' }: RunStatusBadgeProps) {
  const status = getShownRunStatus(run);
  const tone = getRunStatusTone(status);
  const [initialStatus] = useState(status);
  if (isSubtle) {
    return (
      <Text
        variant="body-sm"
        weight="medium"
        tone={match(tone)
          .with('ghost', () => 'muted' as const)
          .otherwise(shownTone => shownTone)}
        className="shrink-0"
      >
        {getRunStatusLabel(status)}
      </Text>
    );
  }
  return (
    <Badge
      key={status}
      variant={tone}
      size={size}
      className={cn(status !== initialStatus && 'motion-safe:animate-status-pop')}
    >
      {isMatching('medium', size) && (
        <PingingStatusDot tone={tone} isPinging={isMatching('running', status)} />
      )}
      {getRunStatusLabel(status)}
    </Badge>
  );
}
