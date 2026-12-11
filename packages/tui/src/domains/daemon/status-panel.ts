import { checkIsUsageLow, formatUsageLeft, getMostUsedLimit } from 'domains/agent/plan-usage';
import type { CurrentUsageLimit } from 'domains/agent/types';
import type { DaemonStatus } from 'domains/daemon/types';
import {
  checkHasSeveralAccounts,
  checkIsOverRunLimit,
  getAccountLimits,
} from 'domains/daemon/utils';
import { formatRelativeCompact, formatSpan } from 'utils/date-time';

import { S, text } from '../../terminal/text';
import type { Line } from '../../terminal/text';

function planUsageLines(status: DaemonStatus, now: number): Line[] {
  const hasSeveralAccounts = checkHasSeveralAccounts(status);
  return getAccountLimits(status).flatMap(({ label, limits }) => {
    const limit = getMostUsedLimit(limits);
    if (limit === undefined) return [];
    return [planUsageLine(hasSeveralAccounts ? label : 'claude', limit, now)];
  });
}

function planUsageLine(label: string, limit: CurrentUsageLimit, now: number): Line {
  return [
    text(`${label} `),
    text(`${formatUsageLeft(limit)} left`, checkIsUsageLow(limit) ? S.boldYellow : S.cyan),
    text(
      ` · ${limit.label.toLowerCase()} resets ${formatRelativeCompact(limit.resetsAt, now)}`,
      S.dim,
    ),
  ];
}

export function statusLines(
  status: DaemonStatus | null,
  error: string | null,
  loadedAt: number | null,
  now: number,
): Line[] {
  if (error) {
    return [
      [text('✗ ', S.red), text('daemon not reachable', S.boldRed)],
      [
        text(
          loadedAt
            ? `showing data from ${formatRelativeCompact(new Date(loadedAt).toISOString(), now)}`
            : 'check it with kombinat status',
          S.dim,
        ),
      ],
    ];
  }
  if (!status) return [[text('connecting…', S.dim)]];
  return [
    [
      text('● ', S.green),
      text('daemon', S.bold),
      text(` pid ${status.pid}`, S.dim),
      text(' · ', S.dim),
      text(`up ${formatSpan(now - new Date(status.startedAt).getTime())}`, S.dim),
    ],
    [
      text('tick '),
      text(formatRelativeCompact(status.lastTickAt, now), S.cyan),
      text(' · ', S.dim),
      text(
        checkIsOverRunLimit(status)
          ? `${status.running} running`
          : `${status.running}/${status.maxConcurrentRuns} running`,
        status.running > 0 ? S.boldYellow : undefined,
      ),
      text(' · ', S.dim),
      text(status.timezone, S.magenta),
    ],
    ...planUsageLines(status, now),
  ];
}
