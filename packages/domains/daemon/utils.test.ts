import assert from 'node:assert/strict';
import { test } from 'node:test';

import { accountNameSchema } from '../agent/ids';
import type { PlanUsage } from '../agent/types';
import type { DaemonStatus } from './types';

import {
  checkHasWeeklyLimit,
  checkIsDiskLow,
  formatCpuLoad,
  formatDiskSpace,
  getAccountLimits,
} from './utils';

test('disk space reads as free of total', () => {
  assert.equal(
    formatDiskSpace({ freeBytes: 182_400_000_000, totalBytes: 494_380_000_000 }),
    '182 GB free of 494 GB',
  );
});

test('a disk with less than 10 GB free is low', () => {
  assert.equal(checkIsDiskLow({ freeBytes: 1_834_000_000, totalBytes: 494_380_000_000 }), true);
  assert.equal(checkIsDiskLow({ freeBytes: 182_400_000_000, totalBytes: 494_380_000_000 }), false);
});

test('the cpu load reads as a whole percentage, or a dash before the first sample', () => {
  assert.equal(formatCpuLoad(0.234), '23%');
  assert.equal(formatCpuLoad(null), '-');
});

const makeStatus = (overrides: Partial<DaemonStatus>): DaemonStatus => ({
  pid: 1,
  startedAt: '2026-10-06T09:00:00Z',
  lastTickAt: '2026-10-06T11:59:50Z',
  routinesDir: '/routines',
  stateDir: '/state',
  claudeBin: 'claude',
  codexBin: 'codex',
  maxConcurrentRuns: 3,
  running: 0,
  timezone: 'UTC',
  now: '2026-10-06T12:00:00Z',
  accounts: [],
  ...overrides,
});

const makeUsage = (usedRatio: number, resetsAt: string): PlanUsage => ({
  updatedAt: '2026-10-06T11:00:00Z',
  session: { usedRatio, resetsAt },
  week: null,
});

test('each account shows its own limits, and one without a current limit is left out', () => {
  const work = accountNameSchema.parse('work');
  const limits = getAccountLimits(
    makeStatus({
      claudeUsage: makeUsage(0.5, '2026-10-06T13:00:00Z'),
      accounts: [
        { name: null, routines: 2, claudeUsage: makeUsage(0.9, '2026-10-06T11:00:00Z') },
        { name: work, routines: 3, claudeUsage: makeUsage(0.4, '2026-10-06T14:00:00Z') },
        { name: accountNameSchema.parse('codex-only'), routines: 1, claudeUsage: null },
      ],
    }),
  );
  assert.deepEqual(
    limits.map(({ account, routines, limits: [limit] }) => [account, routines, limit?.usedRatio]),
    [[work, 3, 0.4]],
  );
});

test('an older daemon without accounts shows the plan of the primary login', () => {
  const limits = getAccountLimits(
    makeStatus({ claudeUsage: makeUsage(0.5, '2026-10-06T13:00:00Z') }),
  );
  assert.deepEqual(
    limits.map(({ account, limits: [limit] }) => [account, limit?.usedRatio]),
    [[null, 0.5]],
  );
});

test('only a weekly limit that has not reset, of an account the daemon reports, has a forecast', () => {
  const week = (resetsAt: string): PlanUsage => ({
    updatedAt: '2026-10-06T11:00:00Z',
    session: null,
    week: { usedRatio: 0.5, resetsAt },
  });
  const withAccount = (claudeUsage: PlanUsage | null) =>
    makeStatus({ accounts: [{ name: null, routines: 1, claudeUsage }] });
  assert.equal(checkHasWeeklyLimit(withAccount(week('2026-10-08T12:00:00Z'))), true);
  assert.equal(checkHasWeeklyLimit(withAccount(week('2026-10-06T11:00:00Z'))), false);
  assert.equal(checkHasWeeklyLimit(withAccount(makeUsage(0.5, '2026-10-06T13:00:00Z'))), false);
  assert.equal(
    checkHasWeeklyLimit(makeStatus({ claudeUsage: week('2026-10-08T12:00:00Z') })),
    false,
  );
});
