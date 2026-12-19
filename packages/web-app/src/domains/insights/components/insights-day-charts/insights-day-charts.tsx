import { SectionHeader } from 'design-system';
import { Box, Grid, Text } from 'design-system/primitives';
import type { Insights } from 'domains/insights/types';
import { getRunBars, getTokenBars } from './day-chart-bars';
import { DayChartSection } from './day-chart-section';

function FailedLegend() {
  return (
    <SectionHeader.Aside>
      <Text className="inline-flex items-center gap-1.5">
        <Box aria-hidden="true" as="span" radius="full" surface="negative" className="h-3 w-0.5" />
        Failed
      </Text>
    </SectionHeader.Aside>
  );
}

interface InsightsDayChartsProps {
  insights: Insights;
}

export function InsightsDayCharts({ insights }: InsightsDayChartsProps) {
  return (
    <Grid gap="6" className="lg:grid-cols-2">
      <DayChartSection
        key={`tokens-${insights.days}`}
        title="Tokens per day"
        aside={<SectionHeader.Aside>Includes cache reads</SectionHeader.Aside>}
        bars={getTokenBars(insights.daily)}
      />
      <DayChartSection
        key={`runs-${insights.days}`}
        title="Runs per day"
        aside={<FailedLegend />}
        bars={getRunBars(insights.daily)}
      />
    </Grid>
  );
}
