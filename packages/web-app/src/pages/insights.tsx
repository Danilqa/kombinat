import { startTransition, useOptimistic, useRef } from 'react';
import { ErrorState, PageHeader, Tabs } from 'design-system';
import { Box } from 'design-system/primitives';
import { insightsPeriodSchema } from 'domains/insights/schemas';
import type { Insights, InsightsPeriod } from 'domains/insights/types';
import {
  InsightsDayCharts,
  InsightsMetricsSection,
  InsightsRoutinesSection,
  InsightsStats,
} from '@web-app/domains/insights/components';
import { useInsights } from '@web-app/domains/insights/queries';
import { useTabSearchParam } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';
import { QueryErrorBoundary } from '@web-app/query-boundary';

const PERIOD_TABS = ['7', '30'] as const;

interface InsightsViewProps {
  insights: Insights;
}

function InsightsView({ insights }: InsightsViewProps) {
  return (
    <Box className="space-y-10">
      <Box className="space-y-6">
        <InsightsStats insights={insights} />
        <InsightsDayCharts insights={insights} />
      </Box>
      <InsightsRoutinesSection insights={insights} />
      <InsightsMetricsSection insights={insights} />
    </Box>
  );
}

interface InsightsContentProps {
  days: InsightsPeriod;
}

function InsightsContent({ days }: InsightsContentProps) {
  const { data, error } = useInsights(days, { isPolling: true });
  return (
    <>
      {error && <ErrorState message={error.message} />}
      <InsightsView insights={data} />
    </>
  );
}

export function InsightsPage() {
  const panelRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useTabSearchParam(PERIOD_TABS, 'days', panelRef, { isKeepingPlaces: true });
  const [shownTab, setShownTab] = useOptimistic<string>(tab);
  const days = insightsPeriodSchema.parse(Number(tab));

  function changeTab(next: string) {
    startTransition(() => {
      setShownTab(next);
      setTab(next);
    });
  }

  return (
    <Tabs.Root value={shownTab} onValueChange={changeTab} className="gap-0">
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
      <Tabs.Content ref={panelRef} value={shownTab}>
        <QueryErrorBoundary resetKeys={[days]}>
          <InsightsContent days={days} />
        </QueryErrorBoundary>
      </Tabs.Content>
    </Tabs.Root>
  );
}
