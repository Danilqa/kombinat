import type { InsightsMetricDay } from 'domains/insights/types';
import { formatMetric } from 'domains/run/metrics';
import type { MetricBar } from './metric-card';
import { formatDayMonth, formatWeekday, parseLocalDate } from 'utils/date-time';

const MAX_CAPTIONED_DAYS = 7;

export function getMetricDayBars(days: InsightsMetricDay[]): MetricBar[] {
  return days.map((day, index) => {
    const date = parseLocalDate(day.date);
    return {
      key: day.date,
      label: `${formatWeekday(date)} ${formatDayMonth(date)}: ${formatMetric(day.total)}`,
      value: day.total,
      caption: days.length <= MAX_CAPTIONED_DAYS ? formatWeekday(date) : null,
      isHighlighted: index === days.length - 1,
    };
  });
}
