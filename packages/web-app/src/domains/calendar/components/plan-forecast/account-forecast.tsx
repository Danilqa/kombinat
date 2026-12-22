import { Stat } from 'design-system';
import { Box, Text, Grid } from 'design-system/primitives';
import { MIN_FORECAST_USED_RATIO } from 'domains/calendar/constants';
import type { PlanForecast } from 'domains/calendar/types';
import { formatRelativeCompact } from 'utils/date-time';
import { formatAddedShare, formatCount, formatPercent } from 'utils/number-format';
import { ForecastBar } from './forecast-bar';
import { EstimateBreakdown } from './estimate-breakdown';
import { EstimateNotes } from './estimate-notes';
import { LimitStat } from './limit-stat';
import { formatWeekTime } from './week-time';

interface AccountForecastProps {
  forecast: PlanForecast;
  label: string | null;
}

export function AccountForecast({ forecast, label }: AccountForecastProps) {
  const { estimate } = forecast;
  return (
    <Box as="section" className="space-y-4 p-4 sm:p-6">
      {label !== null && (
        <Text as="h3" variant="body" weight="medium" tone="fg" className="break-all">
          {label}
        </Text>
      )}
      <Grid as="dl" gapX="6" gapY="4" className="grid-cols-2 sm:grid-cols-3">
        <Stat
          label="Used now"
          value={formatPercent(forecast.usedRatio)}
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
              value={`~${formatPercent(forecast.usedRatio + estimate.plannedRatio)}`}
              note={
                estimate.plannedRuns === 0
                  ? 'No planned runs before it'
                  : `${formatAddedShare(estimate.plannedRatio)} from ${formatCount(estimate.plannedRuns, 'planned run')}`
              }
            />
            <LimitStat forecast={forecast} estimate={estimate} />
          </>
        )}
      </Grid>
      {estimate === null && (
        <Text as="p" variant="body-sm" tone="muted">
          {forecast.usedRatio < MIN_FORECAST_USED_RATIO
            ? `Not enough of the weekly limit used to forecast yet. It starts once ${formatPercent(MIN_FORECAST_USED_RATIO)} is used.`
            : 'No Claude runs this week to forecast from yet. It starts after the next one.'}
        </Text>
      )}
      {estimate !== null && (
        <>
          <ForecastBar usedRatio={forecast.usedRatio} plannedRatio={estimate.plannedRatio} />
          <EstimateBreakdown estimate={estimate} />
          <EstimateNotes estimate={estimate} />
        </>
      )}
    </Box>
  );
}
