// The machine's own login, which a routine without an account runs on. It is null in records.
export const PRIMARY_ACCOUNT = 'primary';

export const LOW_USAGE_LEFT = 0.1;

export const CLAUDE_OPUS = 'claude-opus-5-5';
export const CLAUDE_SONNET = 'claude-sonnet-5-5';
export const CLAUDE_HAIKU = 'claude-haiku-5-5';

// Claude Code has no list of its models on the machine, so these are the ones a subscription runs.
export const CLAUDE_MODELS = ['claude-fable-5-2', CLAUDE_OPUS, CLAUDE_SONNET, CLAUDE_HAIKU];
