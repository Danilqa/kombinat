import { toLocalDate } from 'utils/date-time';

import { TOKEN_USAGE_DAYS } from './constants';
import type { RunRecord, TokenCounts, TokenUsage } from './types';

const tokenFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const shareFormatter = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 });

export function formatTokens(tokens: number): string {
  return tokenFormatter.format(tokens);
}

export function formatTokenShare(share: number): string {
  return share > 0 && share < 0.01 ? '<1%' : shareFormatter.format(share);
}

const TOKEN_UNITS: Record<string, number> = { '': 1, k: 1e3, m: 1e6, b: 1e9 };

// Reads a count of tokens such as 3000000, 500k, 2M or 1.5m. null for anything else.
export function parseTokenCount(value: string): number | null {
  const found = /^(?<amount>\d+(?:\.\d+)?)\s*(?<unit>[kmb]?)$/i.exec(value.trim());
  const scale = TOKEN_UNITS[found?.groups?.['unit']?.toLowerCase() ?? ''];
  if (found?.groups === undefined || scale === undefined) return null;
  const count = Math.round(Number(found.groups['amount']) * scale);
  return count > 0 ? count : null;
}

const exactTokenFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const fullTokenFormatter = new Intl.NumberFormat('en');

// A limit reads short, as 2M or 1.25M, unless that would round it.
export function formatTokenLimit(tokens: number): string {
  const short = exactTokenFormatter.format(tokens);
  return parseTokenCount(short) === tokens ? short : fullTokenFormatter.format(tokens);
}

export function getTokenTotal(counts: TokenCounts): number {
  return counts.input + counts.output + counts.cacheWrite + counts.cacheRead;
}

export function addTokenCounts(
  before: TokenCounts | null,
  after: TokenCounts | null,
): TokenCounts | null {
  if (before === null || after === null) return before ?? after;
  return {
    input: before.input + after.input,
    output: before.output + after.output,
    cacheWrite: before.cacheWrite + after.cacheWrite,
    cacheRead: before.cacheRead + after.cacheRead,
  };
}

export function getTokenUsageStart(now: Date, days = TOKEN_USAGE_DAYS): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
}

// Today and the days before it, oldest first, in the local time zone.
export function getTokenUsageDates(now: Date, days = TOKEN_USAGE_DAYS): string[] {
  const start = getTokenUsageStart(now, days);
  return Array.from({ length: days }, (_, index) =>
    toLocalDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)),
  );
}

type RoutineTokens = Omit<TokenUsage, 'share'>;

function sumRoutineTokens(runs: RunRecord[], dates: string[]): RoutineTokens | null {
  const dayIndexes = new Map(dates.map((date, index) => [date, index]));
  const totals = dates.map(() => 0);
  let counts: TokenCounts | null = null;
  let runCount = 0;
  for (const run of runs) {
    const dayIndex = dayIndexes.get(toLocalDate(new Date(run.startedAt)));
    if (run.tokens === null || dayIndex === undefined) continue;
    counts = addTokenCounts(counts, run.tokens);
    runCount += 1;
    totals[dayIndex] = (totals[dayIndex] ?? 0) + getTokenTotal(run.tokens);
  }
  if (counts === null) return null;
  return {
    runs: runCount,
    counts,
    days: dates.map((date, index) => ({ date, total: totals[index] ?? 0 })),
  };
}

// The runs of each routine that started in the last days and reported tokens, and each one's share of all.
export function buildTokenUsages(runsByRoutine: RunRecord[][], now: Date): (TokenUsage | null)[] {
  const dates = getTokenUsageDates(now);
  const usages = runsByRoutine.map(runs => sumRoutineTokens(runs, dates));
  const allTotal = usages.reduce(
    (sum, usage) => sum + (usage === null ? 0 : getTokenTotal(usage.counts)),
    0,
  );
  return usages.map(usage =>
    usage === null
      ? null
      : { ...usage, share: allTotal === 0 ? 0 : getTokenTotal(usage.counts) / allTotal },
  );
}
