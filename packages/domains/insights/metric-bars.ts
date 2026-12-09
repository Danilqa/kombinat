import { formatDayMonth, formatWeekday, parseLocalDate } from 'utils/date-time';

import { formatMetric } from '../run/metrics';
import type { InsightsMetricDay, MetricBar } from './types';

export function getMetricDayBars(days: InsightsMetricDay[], hasCaptions: boolean): MetricBar[] {
  return days.map((day, index) => {
    const date = parseLocalDate(day.date);
    return {
      key: day.date,
      label: `${formatWeekday(date)} ${formatDayMonth(date)}: ${formatMetric(day.total)}`,
      value: day.total,
      caption: hasCaptions ? formatWeekday(date) : null,
      isHighlighted: index === days.length - 1,
    };
  });
}
