import { match } from 'ts-pattern';

import { formatPercent } from 'utils/number-format';

import { LOW_USAGE_LEFT } from './constants';
import type { CurrentUsageLimit, PlanUsage, UsageLimit, UsageLimitKind } from './types';

export function getUsageLimitLabel(limit: UsageLimitKind): string {
  return match(limit)
    .with('session', () => '5-hour limit')
    .with('week', () => 'weekly limit')
    .with('other', () => 'usage limit')
    .exhaustive();
}

export function getCapitalisedUsageLimitLabel(limit: UsageLimitKind): string {
  const label = getUsageLimitLabel(limit);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

// A limit past its reset is left out: what was used since is unknown until the next run reports it.
export function getCurrentUsageLimits(
  usage: PlanUsage | null | undefined,
  now: number,
): CurrentUsageLimit[] {
  if (!usage) return [];
  const toCurrentLimits = (kind: UsageLimitKind, limit: UsageLimit | null): CurrentUsageLimit[] =>
    limit !== null && new Date(limit.resetsAt).getTime() > now
      ? [{ ...limit, label: getCapitalisedUsageLimitLabel(kind) }]
      : [];
  return [...toCurrentLimits('session', usage.session), ...toCurrentLimits('week', usage.week)];
}

export function getMostUsedLimit(limits: CurrentUsageLimit[]): CurrentUsageLimit | undefined {
  return limits.reduce<CurrentUsageLimit | undefined>(
    (most, limit) => (most === undefined || limit.usedRatio > most.usedRatio ? limit : most),
    undefined,
  );
}

export function getLeftRatio(limit: UsageLimit): number {
  return Math.min(1, Math.max(0, 1 - limit.usedRatio));
}

export function formatUsageLeft(limit: UsageLimit): string {
  return formatPercent(getLeftRatio(limit));
}

export function checkIsUsageLow(limit: UsageLimit): boolean {
  return getLeftRatio(limit) < LOW_USAGE_LEFT;
}
