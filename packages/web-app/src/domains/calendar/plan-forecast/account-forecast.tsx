import { Link } from 'react-router';
import { Stat } from 'design-system';
import { ESTIMATE_RUNS, MIN_FORECAST_USED_RATIO } from 'domains/calendar/constants';
import type { PlanEstimate, PlanForecast, RoutineForecast } from 'domains/calendar/types';
import { formatClock, formatRelativeCompact, formatSpan, formatWeekday } from 'utils/date-time';
import { getRoutinePath } from '@web-app/paths';
import { ForecastBar } from './forecast-bar';

const SHOWN_WAITING_RUNS = 5;
const SHOWN_ROUTINES = 5;

const percentFormatter = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 0,
});

function formatShare(ratio: number): string {
  return ratio > 0 && ratio < 0.005 ? '<1%' : `+${percentFormatter.format(ratio)}`;
}

function formatWeekTime(iso: string): string {
  const date = new Date(iso);
  return `${formatWeekday(date)} ${formatClock(date)}`;
}

function formatRunCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

interface LimitStatProps {
  forecast: PlanForecast;
  estimate: PlanEstimate;
}

function LimitStat({ forecast, estimate }: LimitStatProps) {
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

interface RoutineLinkProps {
  routine: RoutineForecast['routine'];
}

function RoutineLink({ routine }: RoutineLinkProps) {
  return (
    <Link
      to={getRoutinePath(routine)}
      title={routine}
      className="truncate font-mono text-body-sm text-fg underline-offset-4 hover:underline"
    >
      {routine}
    </Link>
  );
}

interface WaitingRunsProps {
  estimate: PlanEstimate;
}

function WaitingRuns({ estimate }: WaitingRunsProps) {
  const shown = estimate.waitingRuns.slice(0, SHOWN_WAITING_RUNS);
  const hiddenCount = estimate.waitingRunCount - shown.length;
  return (
    <section className="min-w-0 space-y-2">
      <h3 className="text-body-sm font-medium text-fg">
        {formatRunCount(estimate.waitingRunCount, 'planned run')} would wait for the reset
      </h3>
      <ul className="space-y-1.5">
        {shown.map(run => (
          <li key={`${run.routine}:${run.start}`} className="flex min-w-0 items-baseline gap-3">
            <time
              dateTime={run.start}
              className="w-20 shrink-0 text-body-sm text-fg-muted tabular-nums"
            >
              {formatWeekTime(run.start)}
            </time>
            <RoutineLink routine={run.routine} />
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && <p className="text-body-sm text-fg-muted">and {hiddenCount} more</p>}
    </section>
  );
}

interface TopRoutinesProps {
  routines: RoutineForecast[];
}

function TopRoutines({ routines }: TopRoutinesProps) {
  const shown = routines.slice(0, SHOWN_ROUTINES);
  const largest = shown[0]?.ratio ?? 0;
  return (
    <section className="min-w-0 space-y-2">
      <h3 className="text-body-sm font-medium text-fg">Most of the forecast</h3>
      <ul className="space-y-2">
        {shown.map(routine => (
          <li key={routine.routine} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3">
            <RoutineLink routine={routine.routine} />
            <span className="text-body-sm text-fg-secondary tabular-nums">
              {formatShare(routine.ratio)} · {formatRunCount(routine.runs, 'run')}
            </span>
            <span aria-hidden="true" className="col-span-2 mt-1 h-1 rounded-full bg-line">
              <span
                className="block h-full rounded-full bg-fg-faint"
                style={{ width: largest === 0 ? 0 : `${(routine.ratio / largest) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface EstimateNotesProps {
  estimate: PlanEstimate;
}

function EstimateNotes({ estimate }: EstimateNotesProps) {
  return (
    <div className="space-y-1 border-t border-line pt-3 text-body-sm text-fg-muted">
      <p>
        Estimated from each routine’s last {ESTIMATE_RUNS} runs and what this week’s runs used so
        far. Your own Claude sessions count too.
      </p>
      {estimate.unestimatedRuns > 0 && (
        <p>
          {formatRunCount(estimate.unestimatedRuns, 'planned run')} of routines without past runs
          {estimate.unestimatedRuns === 1 ? ' isn’t' : ' aren’t'} counted.
        </p>
      )}
      {estimate.waitingRunCount > 0 && (
        <p>To stay under the limit, move a run, pick a smaller model or use another account.</p>
      )}
    </div>
  );
}

interface AccountForecastProps {
  forecast: PlanForecast;
  label: string | null;
}

export function AccountForecast({ forecast, label }: AccountForecastProps) {
  const { estimate } = forecast;
  return (
    <section className="space-y-4 p-4">
      {label !== null && <h3 className="text-body font-medium break-all text-fg">{label}</h3>}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        <Stat
          label="Used now"
          value={percentFormatter.format(forecast.usedRatio)}
          note="of the weekly limit"
        />
        {estimate === null ? (
          <Stat
            label="Resets"
            value={formatWeekTime(forecast.resetsAt)}
            note={formatRelativeCompact(forecast.resetsAt)}
          />
        ) : (
          <>
            <Stat
              label="At the reset"
              value={`~${percentFormatter.format(forecast.usedRatio + estimate.plannedRatio)}`}
              note={
                estimate.plannedRuns === 0
                  ? 'No planned runs before it'
                  : `${formatShare(estimate.plannedRatio)} from ${formatRunCount(estimate.plannedRuns, 'planned run')}`
              }
            />
            <LimitStat forecast={forecast} estimate={estimate} />
          </>
        )}
      </dl>
      {estimate === null && (
        <p className="text-body-sm text-fg-muted">
          {forecast.usedRatio < MIN_FORECAST_USED_RATIO
            ? `Not enough of the weekly limit used to forecast yet. It starts once ${percentFormatter.format(MIN_FORECAST_USED_RATIO)} is used.`
            : 'No Claude runs this week to forecast from yet. It starts after the next one.'}
        </p>
      )}
      {estimate !== null && (
        <>
          <ForecastBar usedRatio={forecast.usedRatio} plannedRatio={estimate.plannedRatio} />
          {(estimate.waitingRunCount > 0 || estimate.routines.length > 0) && (
            <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
              {estimate.waitingRunCount > 0 && <WaitingRuns estimate={estimate} />}
              {estimate.routines.length > 0 && <TopRoutines routines={estimate.routines} />}
            </div>
          )}
          <EstimateNotes estimate={estimate} />
        </>
      )}
    </section>
  );
}
