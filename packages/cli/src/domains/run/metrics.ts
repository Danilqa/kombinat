import type { RunMetrics } from 'domains/run/types';

import { checkIsRecord, parseJson } from '../../utils/json';

const OPEN_TAG = '<run-metrics>';
const CLOSE_TAG = '</run-metrics>';

interface MetricsBlock {
  text: string;
  // What the block holds, null when the message has none or it is not JSON.
  values: unknown;
}

export function appendMetrics(prompt: string, names: string[]): string {
  return `${prompt}

## Metrics

Kombinat keeps the numbers of each run of this routine. End your final message with them as one JSON object, between a ${OPEN_TAG} line and a ${CLOSE_TAG} line, with these keys: ${names.join(', ')}. Each value is a number, and 0 when there is nothing to count. Kombinat saves the numbers and takes them out of your message.
`;
}

function unwrapFence(text: string): string {
  return /^```[\w-]*\n(?<body>[\s\S]*)\n```$/.exec(text)?.groups?.['body']?.trim() ?? text;
}

// The numbers are the last such block of the agent's message.
export function splitMetricsBlock(text: string): MetricsBlock {
  const start = text.lastIndexOf(OPEN_TAG);
  const end = start === -1 ? -1 : text.indexOf(CLOSE_TAG, start);
  if (end === -1) return { text, values: null };
  const block = unwrapFence(text.slice(start + OPEN_TAG.length, end).trim());
  return {
    text: `${text.slice(0, start).trimEnd()}${text.slice(end + CLOSE_TAG.length)}`.trim(),
    values: parseJson(block) ?? null,
  };
}

// Only the names the routine sets, in its order, and only the values that are numbers.
export function pickMetrics(values: unknown, names: string[]): RunMetrics | null {
  if (!checkIsRecord(values)) return null;
  const metrics: RunMetrics = {};
  for (const name of names) {
    const value = values[name];
    if (typeof value === 'number' && Number.isFinite(value)) metrics[name] = value;
  }
  return Object.keys(metrics).length === 0 ? null : metrics;
}
