import { Stat } from 'design-system';
import type { PlanEstimate, PlanForecast } from 'domains/calendar/types';
import { formatSpan } from 'utils/date-time';
import { formatWeekTime } from './week-time';

interface LimitStatProps {
  forecast: PlanForecast;
  estimate: PlanEstimate;
}

export function LimitStat({ forecast, estimate }: LimitStatProps) {
  if (forecast.usedRatio >= 1) {
    return (
      <Stat
        label="Runs out"
        value="Used up"
        note={`Runs wait until ${formatWeekTime(forecast.resetsAt)}`}
      />
    );
  }
  if (estimate.runsOutAt !== null) {
    const ahead = new Date(forecast.resetsAt).getTime() - new Date(estimate.runsOutAt).getTime();
    return (
      <Stat
        label="Runs out"
        value={`~${formatWeekTime(estimate.runsOutAt)}`}
        note={`${formatSpan(ahead)} before the reset`}
      />
    );
  }
  return (
    <Stat label="Resets" value={formatWeekTime(forecast.resetsAt)} note="The planned runs fit" />
  );
}
