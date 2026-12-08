import { Link } from 'react-router';
import { RelativeTime, cn } from 'design-system';
import { getInboxRunSummary } from 'domains/inbox/utils';
import type { FlowCard } from 'domains/routine/types';
import { getRunStatusTone, getShownRunStatus } from 'domains/run/utils';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { getRunPath } from '@web-app/paths';

interface FlowBoardCardProps {
  card: FlowCard;
  stepCount: number;
}

const stepToneClassNames = {
  positive: 'bg-positive',
  negative: 'bg-negative',
  warning: 'bg-warning',
  info: 'bg-info',
  ghost: 'bg-fg-faint',
} as const;

interface StepTrackProps {
  card: FlowCard;
  stepCount: number;
}

function StepTrack({ card, stepCount }: StepTrackProps) {
  const tone = getRunStatusTone(getShownRunStatus(card.run));
  return (
    <span aria-label={`Step ${card.step + 1} of ${stepCount}`} className="flex shrink-0 gap-0.5">
      {Array.from({ length: stepCount }, (_, index) => (
        <span
          key={index}
          className={cn(
            'h-1 w-3 rounded-full',
            index < card.startStep && 'bg-line-faint',
            index >= card.startStep && index < card.step && 'bg-positive',
            index === card.step && stepToneClassNames[tone],
            index > card.step && 'bg-line-strong',
          )}
        />
      ))}
    </span>
  );
}

export function FlowBoardCard({ card, stepCount }: FlowBoardCardProps) {
  const { run } = card;
  const summary = getInboxRunSummary(run);
  return (
    <Link
      to={getRunPath(run.routine, run.id)}
      className="flex min-w-0 flex-col gap-2 rounded-md border border-line bg-raised p-3 transition-colors hover:bg-hover focus-visible:bg-hover"
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-caption text-fg-muted" title={run.routine}>
          {run.routine}
        </span>
        <span className="ml-auto">
          <StepTrack card={card} stepCount={stepCount} />
        </span>
      </span>
      <span className="line-clamp-3 text-body-sm wrap-break-word text-fg">
        {summary || `${run.routine} has not reported yet`}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <RunStatusBadge run={run} />
        <RelativeTime
          iso={run.endedAt ?? run.startedAt}
          className="ml-auto shrink-0 pl-2 text-body-sm text-fg-muted"
        />
      </span>
    </Link>
  );
}
