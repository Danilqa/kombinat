import { SectionHeader } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import { formatInsightsChange } from 'domains/insights/utils';
import type { RoutineName } from 'domains/routine/ids';
import { MetricCard, getMetricDayBars } from '../metric-card';
import { useInsights } from '../queries';

interface RoutineMetricsSectionProps {
  routine: RoutineName;
  names: string[];
}

const DAYS = 7;

export function RoutineMetricsSection({ routine, names }: RoutineMetricsSectionProps) {
  const { data: insights } = useInsights(DAYS);
  if (insights === undefined) return null;
  const emptyDays = insights.daily.map(day => ({ date: day.date, total: 0 }));
  return (
    <Box as="section">
      <SectionHeader.Root aside={<SectionHeader.Aside>Last {DAYS} days</SectionHeader.Aside>}>
        Metrics
      </SectionHeader.Root>
      <Grid gap="4" className="md:grid-cols-2 xl:grid-cols-3">
        {names.map(name => {
          const metric = insights.metrics.find(
            candidate => candidate.routine === routine && candidate.name === name,
          );
          return (
            <MetricCard
              key={name}
              name={name}
              routine={null}
              value={metric?.total ?? 0}
              note={
                metric === undefined
                  ? `None in the last ${DAYS} days`
                  : formatInsightsChange(metric.total, metric.previous, DAYS)
              }
              bars={getMetricDayBars(metric?.daily ?? emptyDays)}
            />
          );
        })}
      </Grid>
    </Box>
  );
}
