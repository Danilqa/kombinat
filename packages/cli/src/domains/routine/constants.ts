export const ROUTINE_SETTINGS = [
  'name',
  'description',
  'schedule',
  'cwd',
  'agent',
  'account',
  'model',
  'fallbackModel',
  'effort',
  'permissionMode',
  'command',
  'maxBudgetUsd',
  'maxBudgetTokens',
  'onUsageLimit',
  'onAgentGiveUp',
  'enabled',
  'webhook',
  'webhookGate',
  'timeoutMinutes',
  'retries',
  'runs',
  'maxParallel',
  'memory',
  'worktree',
  'check',
  'before',
  'after',
  'startsAfter',
  'startsWhen',
] as const;

export const ROUTINE_DEFAULTS_FILE = 'defaults.yaml';

// The settings that defaults.yaml can give every routine of its folder.
export const ROUTINE_DEFAULT_SETTINGS = ['after'] as const;
