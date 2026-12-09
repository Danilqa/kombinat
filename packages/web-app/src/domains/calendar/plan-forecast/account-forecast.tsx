import { Link } from 'react-router';
import { Stat } from 'design-system';
import { Box, Text, HStack, Grid } from 'design-system/primitives';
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
    <Text asChild hasHoverUnderline font="mono" variant="body-sm" tone="fg" className="truncate">
      <Link to={getRoutinePath(routine)} title={routine}>
        {routine}
      </Link>
    </Text>
  );
}

interface WaitingRunsProps {
  estimate: PlanEstimate;
}

function WaitingRuns({ estimate }: WaitingRunsProps) {
  const shown = estimate.waitingRuns.slice(0, SHOWN_WAITING_RUNS);
  const hiddenCount = estimate.waitingRunCount - shown.length;
  return (
    <Box as="section" className="min-w-0 space-y-2">
      <Text as="h3" variant="body-sm" weight="medium" tone="fg">
        {formatRunCount(estimate.waitingRunCount, 'planned run')} would wait for the reset
      </Text>
      <Box as="ul" className="space-y-1.5">
        {shown.map(run => (
          <HStack
            key={`${run.routine}:${run.start}`}
            as="li"
            align="baseline"
            gap="3"
            className="min-w-0"
          >
            <Text
              dateTime={run.start}
              as="time"
              variant="body-sm"
              tone="muted"
              isNumeric
              className="w-20 shrink-0"
            >
              {formatWeekTime(run.start)}
            </Text>
            <RoutineLink routine={run.routine} />
          </HStack>
        ))}
      </Box>
      {hiddenCount > 0 && (
        <Text as="p" variant="body-sm" tone="muted">
          and {hiddenCount} more
        </Text>
      )}
    </Box>
  );
}

interface TopRoutinesProps {
  routines: RoutineForecast[];
}

function TopRoutines({ routines }: TopRoutinesProps) {
  const shown = routines.slice(0, SHOWN_ROUTINES);
  const largest = shown[0]?.ratio ?? 0;
  return (
    <Box as="section" className="min-w-0 space-y-2">
      <Text as="h3" variant="body-sm" weight="medium" tone="fg">
        Most of the forecast
      </Text>
      <Box as="ul" className="space-y-2">
        {shown.map(routine => (
          <Grid key={routine.routine} as="li" gapX="3" className="grid-cols-fill-fit">
            <RoutineLink routine={routine.routine} />
            <Text variant="body-sm" tone="secondary" isNumeric>
              {formatShare(routine.ratio)} · {formatRunCount(routine.runs, 'run')}
            </Text>
            <Box
              aria-hidden="true"
              as="span"
              radius="full"
              surface="line"
              className="col-span-2 mt-1 h-1"
            >
              <Box
                as="span"
                radius="full"
                surface="fg-faint"
                className="block h-full"
                style={{ width: largest === 0 ? 0 : `${(routine.ratio / largest) * 100}%` }}
              />
            </Box>
          </Grid>
        ))}
      </Box>
    </Box>
  );
}

interface EstimateNotesProps {
  estimate: PlanEstimate;
}

function EstimateNotes({ estimate }: EstimateNotesProps) {
  return (
    <Box
      borderSide="top"
      border="default"
      variant="body-sm"
      tone="muted"
      className="space-y-1 pt-3"
    >
      <Text as="p">
        Estimated from each routine’s last {ESTIMATE_RUNS} runs and what this week’s runs used so
        far. Your own Claude sessions count too.
      </Text>
      {estimate.unestimatedRuns > 0 && (
        <Text as="p">
          {formatRunCount(estimate.unestimatedRuns, 'planned run')} of routines without past runs
          {estimate.unestimatedRuns === 1 ? ' isn’t' : ' aren’t'} counted.
        </Text>
      )}
      {estimate.waitingRunCount > 0 && (
        <Text as="p">
          To stay under the limit, move a run, pick a smaller model or use another account.
        </Text>
      )}
    </Box>
  );
}

interface AccountForecastProps {
  forecast: PlanForecast;
  label: string | null;
}

export function AccountForecast({ forecast, label }: AccountForecastProps) {
  const { estimate } = forecast;
  return (
    <Box as="section" className="space-y-4 p-4">
      {label !== null && (
        <Text as="h3" variant="body" weight="medium" tone="fg" className="break-all">
          {label}
        </Text>
      )}
      <Grid as="dl" gapX="6" gapY="4" className="grid-cols-2 sm:grid-cols-3">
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
      </Grid>
      {estimate === null && (
        <Text as="p" variant="body-sm" tone="muted">
          {forecast.usedRatio < MIN_FORECAST_USED_RATIO
            ? `Not enough of the weekly limit used to forecast yet. It starts once ${percentFormatter.format(MIN_FORECAST_USED_RATIO)} is used.`
            : 'No Claude runs this week to forecast from yet. It starts after the next one.'}
        </Text>
      )}
      {estimate !== null && (
        <>
          <ForecastBar usedRatio={forecast.usedRatio} plannedRatio={estimate.plannedRatio} />
          {(estimate.waitingRunCount > 0 || estimate.routines.length > 0) && (
            <Grid gapX="8" gapY="5" className="md:grid-cols-2">
              {estimate.waitingRunCount > 0 && <WaitingRuns estimate={estimate} />}
              {estimate.routines.length > 0 && <TopRoutines routines={estimate.routines} />}
            </Grid>
          )}
          <EstimateNotes estimate={estimate} />
        </>
      )}
    </Box>
  );
}
