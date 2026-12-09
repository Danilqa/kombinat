import { formatDayMonth, formatWeekday, parseLocalDate } from 'utils/date-time';

import { formatMetric } from '../run/metrics';
import { MAX_CAPTIONED_DAYS } from './constants';
import type { InsightsMetricDay, MetricBar } from './types';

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
