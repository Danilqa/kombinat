import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { Card, DayBar, cn, getNextDayBarIndex } from 'design-system';
import { Text, HStack, Box } from 'design-system/primitives';
import type { InsightsMetricDay } from 'domains/insights/types';
import { getMetricDayBars } from 'domains/insights/metric-bars';
import type { RoutineName } from 'domains/routine/ids';
import { formatMetric, getMetricLabel } from 'domains/run/metrics';
import { getRoutinePath } from '@web-app/paths';
import { checkHasDayCaptions } from '../day-captions';

interface MetricCardProps {
  name: string;
  routine: RoutineName | null;
  value: number;
  note: string;
  days: InsightsMetricDay[];
}

export function MetricCard({ name, routine, value, note, days }: MetricCardProps) {
  const label = getMetricLabel(name);
  const hasCaptions = checkHasDayCaptions(days.length);
  const bars = getMetricDayBars(days, hasCaptions);
  const maxTotal = Math.max(...bars.map(bar => bar.value));
  const [focusedIndex, setFocusedIndex] = useState(bars.length - 1);

  function moveFocus(event: KeyboardEvent<HTMLOListElement>) {
    const next = getNextDayBarIndex(event.key, focusedIndex, bars.length);
    if (next === null) return;
    event.preventDefault();
    setFocusedIndex(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=img]')[next]?.focus();
  }

  return (
    <Card.Root padding="small" className="gap-4">
      <HStack align="start" justify="between" gap="3">
        <Box className="min-w-0">
          <Text as="h3" variant="body" weight="medium" tone="fg" className="truncate" title={name}>
            {label}
          </Text>
          {routine !== null && (
            <Text
              asChild
              hasHoverUnderline
              variant="body-sm"
              tone="muted"
              className="block truncate"
            >
              <Link to={getRoutinePath(routine)}>{routine}</Link>
            </Text>
          )}
        </Box>
        <Box className="shrink-0 text-right">
          <Text as="div" variant="title-sm" weight="medium" tone="fg" isNumeric>
            {formatMetric(value)}
          </Text>
          <Text as="div" variant="body-sm" tone="muted">
            {note}
          </Text>
        </Box>
      </HStack>
      <HStack
        aria-label={label}
        as="ol"
        className={cn(hasCaptions ? 'gap-1.5 sm:gap-2' : 'gap-0.5')}
        onKeyDown={moveFocus}
      >
        {bars.map((bar, index) => (
          <DayBar
            key={bar.key}
            label={bar.label}
            segments={[{ value: bar.value, tone: bar.isHighlighted ? 'strong' : 'faint' }]}
            maxTotal={maxTotal}
            caption={bar.caption}
            size="medium"
            tabIndex={index === focusedIndex ? 0 : -1}
          />
        ))}
      </HStack>
    </Card.Root>
  );
}
