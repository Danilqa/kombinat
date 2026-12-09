import type { z } from 'zod';

import type { AccountName } from '../agent/ids';
import type { CurrentUsageLimit } from '../agent/types';
import type { accountStatusSchema, daemonStatusSchema, diskSpaceSchema } from './schemas';

export type AccountStatus = z.infer<typeof accountStatusSchema>;

export type DaemonStatus = z.infer<typeof daemonStatusSchema>;

export type DiskSpace = z.infer<typeof diskSpaceSchema>;

export type DaemonHealth = 'healthy' | 'stale' | 'unreachable';

export interface AccountLimits {
  account: AccountName | null;
  label: string;
  routines: number;
  limits: CurrentUsageLimit[];
  updatedAt: string;
}
