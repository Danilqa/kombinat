import { Link } from 'react-router';
import { Badge, RelativeTime, StatusDot } from 'design-system';
import type { RoutineSummary } from 'domains/routine/types';
import {
  getChainConditionLabel,
  getRunStatusLabel,
  getRunStatusTone,
  getShownRunStatus,
} from 'domains/run/utils';
import { getRoutinePath } from '@web-app/paths';

interface FlowMapNodeProps {
  routine: RoutineSummary;
}

function getStartNote({ startsAfter, startsWhen, scheduleHuman }: RoutineSummary): string {
  if (startsAfter === null || startsWhen === null) return scheduleHuman;
  return `Starts ${getChainConditionLabel(startsWhen, startsAfter)}`;
}

export function FlowMapNode({ routine }: FlowMapNodeProps) {
  const { lastRun } = routine;
  const status = lastRun === null ? null : getShownRunStatus(lastRun);
  const note = getStartNote(routine);
  return (
    <Link
      to={getRoutinePath(routine.name)}
      className="flex min-w-0 flex-col gap-1 rounded-md border border-line px-3 py-2.5 transition-colors hover:bg-hover focus-visible:bg-hover"
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-body-sm text-fg" title={routine.name}>
          {routine.name}
        </span>
        {!routine.enabled && (
          <Badge variant="ghost" size="small" className="ml-auto">
            Off
          </Badge>
        )}
      </span>
      <span className="line-clamp-2 text-body-sm wrap-break-word text-fg-muted">{note}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-body-sm text-fg-secondary">
        {status === null || lastRun === null ? (
          <>
            <StatusDot tone="ghost" />
            No runs yet
          </>
        ) : (
          <>
            <StatusDot tone={getRunStatusTone(status)} />
            {getRunStatusLabel(status)}
            <RelativeTime
              iso={lastRun.endedAt ?? lastRun.startedAt}
              className="ml-auto shrink-0 pl-2 text-fg-muted"
            />
          </>
        )}
      </span>
    </Link>
  );
}
