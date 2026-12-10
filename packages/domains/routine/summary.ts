import { checkIsRunActive } from '../run/status';
import type { RunRecord, TokenUsage } from '../run/types';
import type { OneTimeRun, Skip } from '../scheduler/types';
import { getRoutineNextRunAt } from '../scheduler/utils';
import type { RoutineSummary } from './types';
import { getScheduleLabel } from './utils';

type RoutineStateField =
  | 'scheduleHuman'
  | 'nextRunAt'
  | 'queuedWebhooks'
  | 'file'
  | 'running'
  | 'lastRun'
  | 'lastSkip'
  | 'tokenUsage';

export interface RoutineSettings extends Omit<RoutineSummary, RoutineStateField | 'fallbackModel'> {
  fallbackModel: string | null;
}

export interface RoutineSummaryInput {
  settings: RoutineSettings;
  runs: RunRecord[];
  oneTimeRuns: OneTimeRun[];
  lastSkip: Skip | null;
  queuedWebhooks: number;
  tokenUsage: TokenUsage | null;
  isStarting: boolean;
  hasQueuedRuns: boolean;
  file: string;
  now: Date;
}

export function buildRoutineSummary({
  settings,
  runs,
  oneTimeRuns,
  lastSkip,
  queuedWebhooks,
  tokenUsage,
  isStarting,
  hasQueuedRuns,
  file,
  now,
}: RoutineSummaryInput): RoutineSummary {
  return {
    name: settings.name,
    description: settings.description,
    schedule: settings.schedule,
    scheduleHuman: getScheduleLabel(settings.schedule),
    nextRunAt: getRoutineNextRunAt(settings, oneTimeRuns, now),
    enabled: settings.enabled,
    group: settings.group,
    webhook: settings.webhook,
    webhookGate: settings.webhookGate,
    poll: settings.poll,
    pollMinutes: settings.pollMinutes,
    check: settings.check,
    queuedWebhooks,
    agent: settings.agent,
    account: settings.account,
    model: settings.model,
    fallbackModel: settings.fallbackModel,
    effort: settings.effort,
    permissionMode: settings.permissionMode,
    command: settings.command,
    cwd: settings.cwd,
    timeoutMinutes: settings.timeoutMinutes,
    retries: settings.retries,
    runs: settings.runs,
    maxParallel: settings.maxParallel,
    worktree: settings.worktree,
    maxBudgetUsd: settings.maxBudgetUsd,
    maxBudgetTokens: settings.maxBudgetTokens,
    file,
    running: isStarting || hasQueuedRuns || runs.some(checkIsRunActive),
    lastRun: runs[0] ?? null,
    lastSkip,
    tokenUsage,
    memory: settings.memory,
    metrics: settings.metrics,
    startsAfter: settings.startsAfter,
    startsWhen: settings.startsWhen,
    approval: settings.approval,
  };
}
