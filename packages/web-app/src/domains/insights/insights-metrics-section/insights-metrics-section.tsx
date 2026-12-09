import { SectionHeader } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import type { Insights } from 'domains/insights/types';
import { formatInsightsChange } from 'domains/insights/utils';
import { MetricCard, getMetricDayBars } from '../metric-card';

interface InsightsMetricsSectionProps {
  insights: Insights;
}

export function InsightsMetricsSection({ insights }: InsightsMetricsSectionProps) {
  const { metrics, days } = insights;
  if (metrics.length === 0) return null;
  return (
    <Box as="section">
      <SectionHeader.Root
        aside={<SectionHeader.Aside>What the runs reported, per day</SectionHeader.Aside>}
      >
        Metrics
      </SectionHeader.Root>
      <Grid gap="4" className="md:grid-cols-2 xl:grid-cols-3">
        {metrics.map(metric => (
          <MetricCard
            key={`${metric.routine} ${metric.name}`}
            name={metric.name}
            routine={metric.routine}
            value={metric.total}
            note={formatInsightsChange(metric.total, metric.previous, days)}
            bars={getMetricDayBars(metric.daily)}
          />
        ))}
      </Grid>
    </Box>
  );
}
