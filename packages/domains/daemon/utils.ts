import { formatBytes, formatPercent } from 'utils/number-format';

import { getCurrentUsageLimits } from '../agent/plan-usage';
import { getAccountLabel } from '../agent/utils';
import { LOW_DISK_BYTES, STALE_TICK_MS } from './constants';
import type { AccountLimits, DaemonHealth, DaemonStatus, DiskSpace } from './types';

function checkIsTickStale(status: DaemonStatus): boolean {
  if (status.lastTickAt === null) return true;
  return new Date(status.now).getTime() - new Date(status.lastTickAt).getTime() > STALE_TICK_MS;
}

export function getDaemonHealth(status: DaemonStatus | undefined, hasError: boolean): DaemonHealth {
  if (hasError || status === undefined) return 'unreachable';
  return checkIsTickStale(status) ? 'stale' : 'healthy';
}

export function checkIsOverRunLimit(status: DaemonStatus): boolean {
  return status.running > status.maxConcurrentRuns;
}

export function checkIsDiskLow(disk: DiskSpace): boolean {
  return disk.freeBytes < LOW_DISK_BYTES;
}

export function formatDiskSpace(disk: DiskSpace): string {
  return `${formatBytes(disk.freeBytes)} free of ${formatBytes(disk.totalBytes)}`;
}

export function formatCpuLoad(load: number | null): string {
  return load === null ? '-' : formatPercent(load);
}

export function checkHasSeveralAccounts(status: Pick<DaemonStatus, 'accounts'>): boolean {
  return status.accounts.length > 1;
}

// The Claude limits of each login that has some left to show. An older daemon reports the primary one only.
export function getAccountLimits(status: DaemonStatus): AccountLimits[] {
  const now = new Date(status.now).getTime();
  const accounts =
    status.accounts.length > 0
      ? status.accounts
      : [{ name: null, routines: 0, claudeUsage: status.claudeUsage ?? null }];
  return accounts.flatMap(({ name, routines, claudeUsage }) => {
    const limits = getCurrentUsageLimits(claudeUsage, now);
    if (claudeUsage === null || limits.length === 0) return [];
    const label = getAccountLabel(name);
    return [{ account: name, label, routines, limits, updatedAt: claudeUsage.updatedAt }];
  });
}

// A daemon that reports accounts also forecasts their weekly limits, until each resets.
export function checkHasWeeklyLimit(status: DaemonStatus): boolean {
  const now = new Date(status.now).getTime();
  return status.accounts.some(({ claudeUsage }) => {
    const week = claudeUsage?.week ?? null;
    return week !== null && new Date(week.resetsAt).getTime() > now;
  });
}
