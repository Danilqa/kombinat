import { useState } from 'react';
import { isMatching } from 'ts-pattern';

import { Badge, PingingStatusDot, cn } from 'design-system';
import { getRunStatusLabel, getShownRunStatus } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { getRunStatusTone } from '../run-status-tone';

interface RunStatusBadgeProps {
  run: Pick<RunRecord, 'status' | 'replyPid'>;
}

export function RunStatusBadge({ run }: RunStatusBadgeProps) {
  const status = getShownRunStatus(run);
  const tone = getRunStatusTone(status);
  const [initialStatus] = useState(status);
  return (
    <Badge
      key={status}
      variant={tone}
      size="medium"
      className={cn(status !== initialStatus && 'motion-safe:animate-status-pop')}
    >
      <PingingStatusDot tone={tone} isPinging={isMatching('running', status)} />
      {getRunStatusLabel(status)}
    </Badge>
  );
}
