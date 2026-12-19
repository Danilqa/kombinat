import { Card, Stat } from 'design-system';
import { Grid } from 'design-system/primitives';
import type { Insights, InsightsTotals } from 'domains/insights/types';
import {
  formatFailedShare,
  formatInsightsChange,
  formatRetentionNote,
} from 'domains/insights/utils';
import { formatTokens } from 'domains/run/tokens';
import { formatDuration } from 'utils/date-time';
import { formatNumber } from 'utils/number-format';

interface InsightsStatsProps {
  insights: Insights;
}

export function InsightsStats({ insights }: InsightsStatsProps) {
  const { current, previous, days, retentionDays } = insights;
  const getChange = (value: number, pick: (totals: InsightsTotals) => number | null) =>
    previous === null
      ? formatRetentionNote(retentionDays)
      : formatInsightsChange(value, pick(previous), days);
  return (
    <Card.Root padding="inset">
      <Grid as="dl" gap="6" className="grid-cols-2 md:grid-cols-4">
        <Stat
          label="Tokens"
          value={formatTokens(current.tokens)}
          note={getChange(current.tokens, totals => totals.tokens)}
        />
        <Stat
          label="Runs"
          value={formatNumber(current.runs)}
          note={getChange(current.runs, totals => totals.runs)}
        />
        <Stat
          label="Failed"
          value={formatNumber(current.failed)}
          note={formatFailedShare(current)}
        />
        <Stat
          label="Average run time"
          value={formatDuration(current.averageRunMs)}
          note={
            current.averageRunMs !== null
              ? getChange(current.averageRunMs, totals => totals.averageRunMs)
              : current.finished === 0
                ? 'No finished runs'
                : 'Only aborted runs'
          }
        />
      </Grid>
    </Card.Root>
  );
}
