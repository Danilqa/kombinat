import { ErrorState, LoadingState, PageHeader, SectionHeader, Tabs } from 'design-system';
import { Box, Text, Grid } from 'design-system/primitives';
import { insightsPeriodSchema } from 'domains/insights/schemas';
import type { Insights } from 'domains/insights/types';
import {
  getRunBars,
  getTokenBars,
  DayChartSection,
  InsightsMetricsSection,
  InsightsRoutinesSection,
  InsightsStats,
} from '@web-app/domains/insights/components';
import { useInsights } from '@web-app/domains/insights/queries';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';

const PERIOD_TABS = ['7', '30'] as const;

function FailedLegend() {
  return (
    <SectionHeader.Aside>
      <Text className="inline-flex items-center gap-1.5">
        <Box aria-hidden="true" as="span" radius="full" surface="negative" className="size-2" />
        Failed
      </Text>
    </SectionHeader.Aside>
  );
}

interface InsightsViewProps {
  insights: Insights;
}

function InsightsView({ insights }: InsightsViewProps) {
  return (
    <Box className="space-y-10">
      <InsightsStats insights={insights} />
      <Grid gap="10" className="lg:grid-cols-2 lg:gap-6">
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
      <InsightsRoutinesSection insights={insights} />
      <InsightsMetricsSection insights={insights} />
    </Box>
  );
}

export function InsightsPage() {
  const [tab, setTab] = useTabSearchParam(PERIOD_TABS, 'days');
  const days = insightsPeriodSchema.parse(Number(tab));
  const { data, error, isPending } = useInsights(days);

  return (
    <Tabs.Root value={tab} onValueChange={setTab} className="gap-0">
      <DocumentTitle title="Insights" />
      <PageHeader.Root
        title="Insights"
        aside={
          <Tabs.List aria-label="Period">
            {PERIOD_TABS.map(period => (
              <Tabs.Trigger key={period} value={period}>
                {period} days
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        }
      />
      <Tabs.Content value={tab}>
        {error && <ErrorState message={error.message} />}
        {isPending && <LoadingState />}
        {data && <InsightsView insights={data} />}
      </Tabs.Content>
    </Tabs.Root>
  );
}
