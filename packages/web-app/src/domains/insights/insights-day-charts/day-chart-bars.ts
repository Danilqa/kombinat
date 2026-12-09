import type { DayBarTone } from 'design-system';
import type { InsightsDay } from 'domains/insights/types';
import { formatTokens } from 'domains/run/tokens';
import { formatCount } from 'utils/number-format';
import type { DayChartBar } from './day-chart-section';

function getBarTone(index: number, days: InsightsDay[]): DayBarTone {
  return index === days.length - 1 ? 'strong' : 'faint';
}

export function getTokenBars(days: InsightsDay[]): DayChartBar[] {
  return days.map((day, index) => ({
    date: day.date,
    segments: [{ value: day.tokens, tone: getBarTone(index, days) }],
    summary: `${formatTokens(day.tokens)} tokens`,
  }));
}

export function getRunBars(days: InsightsDay[]): DayChartBar[] {
  return days.map((day, index) => ({
    date: day.date,
    segments: [
      { value: day.failed, tone: 'negative' },
      { value: day.runs - day.failed, tone: getBarTone(index, days) },
    ],
    summary: [
      formatCount(day.runs, 'run'),
      ...(day.failed > 0 ? [`${day.failed} failed`] : []),
    ].join(', '),
  }));
}
