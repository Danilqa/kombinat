import type { RunMetrics } from './types';

const metricFormatter = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export function formatMetric(value: number): string {
  return metricFormatter.format(value);
}

function formatMetricWord(word: string, index: number): string {
  if (/^[A-Z\d]{2,}s?$/.test(word)) return word;
  const lower = word.toLowerCase();
  return index === 0 ? `${lower.charAt(0).toUpperCase()}${lower.slice(1)}` : lower;
}

export function getMetricLabel(name: string): string {
  return name
    .replaceAll('_', ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z]{2,})/g, '$1 $2')
    .split(' ')
    .filter(word => word !== '')
    .map(formatMetricWord)
    .join(' ');
}

export function getMetricsLabel(metrics: RunMetrics): string {
  return Object.entries(metrics)
    .map(([name, value]) => `${getMetricLabel(name)} ${formatMetric(value)}`)
    .join(' · ');
}
