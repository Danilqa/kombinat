// About 5,000 tokens, which every run of the routine reads.
export const MEMORY_MAX_LENGTH = 20_000;

export const ROUTINE_NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

// The dashboards' own name for every routine, so no group can take it.
export const ALL_GROUPS = 'all';

export const AGENT_KIND_ERROR =
  'A template that runs a command keeps it, and a template for an agent takes claude or codex';
