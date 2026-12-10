import type { AgentName } from 'domains/agent/types';
import type { RoutineName } from 'domains/routine/ids';
import type { ChainCondition } from 'domains/routine/types';

import type { AgentSettings } from '../agent/types';
import type { ROUTINE_DEFAULT_SETTINGS, ROUTINE_SETTINGS } from './constants';

export interface Routine extends AgentSettings {
  name: RoutineName;
  description: string;
  group: string | null;
  schedule: string | null;
  cwd: string;
  agent: AgentName;
  enabled: boolean;
  webhook: boolean;
  webhookGate: string | null;
  poll: string | null;
  pollMinutes: number | null;
  timeoutMinutes: number;
  retries: number;
  runs: number;
  maxParallel: number;
  memory: boolean;
  metrics: string[];
  worktree: boolean;
  check: string | null;
  before: string | null;
  after: string | null;
  startsAfter: RoutineName | null;
  // null when the routine does not start after another one.
  startsWhen: ChainCondition | null;
  approval: boolean;
  prompt: string;
  file: string;
}

export type RoutineSetting = (typeof ROUTINE_SETTINGS)[number];

export type RoutineDefaultSetting = (typeof ROUTINE_DEFAULT_SETTINGS)[number];

export interface RoutineDefaults {
  after: string | null;
}
