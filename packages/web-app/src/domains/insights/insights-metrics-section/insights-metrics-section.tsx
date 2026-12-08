import { Link } from 'react-router';
import { Card, Table, SectionHeader } from 'design-system';
import type { Insights, InsightsMetric, InsightsPeriod } from 'domains/insights/types';
import { formatInsightsChange } from 'domains/insights/utils';
import { formatMetric } from 'domains/run/utils';
import { useRowLink } from '@web-app/hooks';
import { getRoutinePath } from '@web-app/paths';

interface MetricRowProps {
  metric: InsightsMetric;
  days: InsightsPeriod;
}

function MetricRow({ metric, days }: MetricRowProps) {
  const getRowClickHandler = useRowLink();
  const path = getRoutinePath(metric.routine);
  return (
    <Table.Row className="cursor-pointer" onClick={getRowClickHandler(path)}>
      <Table.Cell className="w-full max-w-0">
        <Link
          to={path}
          className="block truncate font-medium underline-offset-4 hover:underline"
          title={metric.routine}
        >
          {metric.routine}
        </Link>
      </Table.Cell>
      <Table.Cell className="font-mono">{metric.name}</Table.Cell>
      <Table.Cell className="text-right tabular-nums">{formatMetric(metric.total)}</Table.Cell>
      <Table.Cell className="text-right text-fg-secondary tabular-nums">{metric.runs}</Table.Cell>
      <Table.Cell className="text-right whitespace-nowrap text-fg-secondary max-md:hidden">
        {formatInsightsChange(metric.total, metric.previous, days)}
      </Table.Cell>
    </Table.Row>
  );
}

interface InsightsMetricsSectionProps {
  insights: Insights;
}

export function InsightsMetricsSection({ insights }: InsightsMetricsSectionProps) {
  const { metrics, days } = insights;
  if (metrics.length === 0) return null;
  return (
    <section>
      <SectionHeader.Root aside={<SectionHeader.Aside>What the runs reported</SectionHeader.Aside>}>
        Metrics
      </SectionHeader.Root>
      <Card.Root className="overflow-visible">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Routine</Table.Head>
              <Table.Head>Metric</Table.Head>
              <Table.Head className="text-right">Total</Table.Head>
              <Table.Head className="text-right">Runs</Table.Head>
              <Table.Head className="text-right max-md:hidden">Change</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {metrics.map(metric => (
              <MetricRow key={`${metric.routine} ${metric.name}`} metric={metric} days={days} />
            ))}
          </Table.Body>
        </Table.Root>
      </Card.Root>
    </section>
  );
}
