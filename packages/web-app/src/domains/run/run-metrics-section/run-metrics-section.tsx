import { Card, DetailList, SectionHeader } from 'design-system';
import { Box } from 'design-system/primitives';
import { formatMetric, getMetricLabel } from 'domains/run/metrics';
import type { RunMetrics } from 'domains/run/types';

interface RunMetricsSectionProps {
  metrics: RunMetrics;
}

export function RunMetricsSection({ metrics }: RunMetricsSectionProps) {
  return (
    <Box as="section">
      <SectionHeader.Root>Metrics</SectionHeader.Root>
      <Card.Root>
        <DetailList
          entries={Object.entries(metrics).map(([name, value]) => ({
            label: getMetricLabel(name),
            value: formatMetric(value),
          }))}
        />
      </Card.Root>
    </Box>
  );
}
