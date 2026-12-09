import { ErrorState, LoadingState, PageHeader, Tabs } from 'design-system';
import { Box } from 'design-system/primitives';
import { insightsPeriodSchema } from 'domains/insights/schemas';
import type { Insights } from 'domains/insights/types';
import {
  InsightsDayCharts,
  InsightsMetricsSection,
  InsightsRoutinesSection,
  InsightsStats,
} from '@web-app/domains/insights/components';
import { useInsights } from '@web-app/domains/insights/queries';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';

const PERIOD_TABS = ['7', '30'] as const;

interface InsightsViewProps {
  insights: Insights;
}

function InsightsView({ insights }: InsightsViewProps) {
  return (
    <Box className="space-y-10">
      <InsightsStats insights={insights} />
      <InsightsDayCharts insights={insights} />
      <InsightsRoutinesSection insights={insights} />
      <InsightsMetricsSection insights={insights} />
    </Box>
  );
}

export function InsightsPage() {
  const [tab, setTab] = useTabSearchParam(PERIOD_TABS, 'days');
  const days = insightsPeriodSchema.parse(Number(tab));
  const { data, error, isPending } = useInsights(days, { isPolling: true });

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
