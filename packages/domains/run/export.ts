import { isMatching, match } from 'ts-pattern';

import { formatDuration } from 'utils/date-time';
import { formatNumber } from 'utils/number-format';

import { getUsageLimitLabel } from '../agent/plan-usage';
import type { TranscriptItem } from '../transcript/types';
import {
  formatToolInput,
  getHookLabel,
  getMessageLabel,
  getModelFallbackReasonLabel,
  getRetryNextLabel,
  getRetryStopLabel,
  getToolResultText,
  getTranscriptEmptyLabel,
  getTranscriptResultLabel,
  getTurnsLabel,
  getUsageLimitPauseLabel,
} from '../transcript/utils';
import { checkIsRunActive, getRunDurationMs, getRunStatusLabel, getTriggerLabel } from './status';
import { formatTokens, getTokenTotal } from './tokens';
import type { RunRecord, RunWithTranscript, TokenCounts } from './types';

// Long tool inputs and results are mostly file contents and logs, which bury the steps a reader came for.
const MAX_TOOL_TEXT_LENGTH = 4000;

interface SecretPattern {
  label: string;
  pattern: RegExp;
}

// Prefixes that providers put on their keys. Ordinary text and hashes have none of them.
const SECRET_PATTERNS: SecretPattern[] = [
  {
    label: 'private key',
    pattern:
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/g,
  },
  { label: 'Anthropic API key', pattern: /\bsk-ant-[\w-]{20,}/g },
  { label: 'OpenAI API key', pattern: /\bsk-(?:proj-|svcacct-|admin-)?[\w-]{32,}/g },
  { label: 'GitHub token', pattern: /\b(?:gh[oprsu]_[A-Za-z0-9]{36,}|github_pat_\w{22,})/g },
  { label: 'GitLab token', pattern: /\bglpat-[\w-]{20,}/g },
  { label: 'Slack token', pattern: /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/g },
  { label: 'AWS access key', pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { label: 'Google API key', pattern: /\bAIza[\w-]{35}/g },
  { label: 'Stripe key', pattern: /\b[rs]k_(?:live|test)_[A-Za-z0-9]{16,}/g },
  { label: 'npm token', pattern: /\bnpm_[A-Za-z0-9]{36}\b/g },
  {
    label: 'JSON web token',
    pattern: /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/g,
  },
];

// An environment variable named like a secret: API_KEY=…, GITHUB_TOKEN: "…". A $ value only names another variable.
const SECRET_VARIABLE =
  /\b([A-Z][A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD|PASSWD)[A-Z0-9_]*)(["']?\s*[=:]\s*["']?)([^\s"'$][^\s"']{7,})/g;
const BEARER = /\b(Bearer\s+)([\w.~+/-]{20,}=*)/g;

export interface RunExportOptions {
  hasToolCalls: boolean;
  hasTokens: boolean;
}

export interface HiddenSecret {
  label: string;
  count: number;
}

export interface RunExport {
  markdown: string;
  // The blocks the Markdown is made of, each whole. A long run is converted a few of them at a time.
  sections: string[];
  // What was taken out of the text before it could be shared, most often first.
  hiddenSecrets: HiddenSecret[];
}

// Code that reads a setting, such as MAX_TOKENS = getLimit(), has no digits in its value, and a secret almost always has.
function checkLooksLikeSecret(value: string): boolean {
  return /\d/.test(value) && /[A-Za-z]/.test(value) && !/[()]/.test(value);
}

// Counts each secret once, however often the run repeated it.
class SecretFilter {
  private readonly found = new Map<string, Set<string>>();

  hide(text: string): string {
    let result = text;
    for (const { label, pattern } of SECRET_PATTERNS) {
      result = result.replace(pattern, secret => this.replace(label, secret));
    }
    return result
      .replace(SECRET_VARIABLE, (found: string, name: string, separator: string, value: string) =>
        checkLooksLikeSecret(value)
          ? `${name}${separator}${this.replace('variable value', value)}`
          : found,
      )
      .replace(
        BEARER,
        (_, prefix: string, token: string) => `${prefix}${this.replace('bearer token', token)}`,
      );
  }

  list(): HiddenSecret[] {
    return [...this.found]
      .map(([label, secrets]) => ({ label, count: secrets.size }))
      .sort((a, b) => b.count - a.count);
  }

  private replace(label: string, secret: string): string {
    const secrets = this.found.get(label) ?? new Set();
    this.found.set(label, secrets.add(secret));
    return `[hidden ${label}]`;
  }
}

function getLongestRun(text: string, char: string): number {
  let longest = 0;
  let current = 0;
  for (const value of text) {
    current = value === char ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

// A fence longer than any backtick run inside keeps the text from closing it early.
function fence(text: string, language = ''): string {
  const marks = '`'.repeat(Math.max(3, getLongestRun(text, '`') + 1));
  return `${marks}${language}\n${text}\n${marks}`;
}

function inlineCode(text: string): string {
  const marks = '`'.repeat(getLongestRun(text, '`') + 1);
  const padding = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${marks}${padding}${text}${padding}${marks}`;
}

function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>#|~]/g, '\\$&');
}

// Agent text with a code fence that never closes would turn the rest of the file into code.
function closeOpenFence(text: string): string {
  let open: string | null = null;
  for (const line of text.split('\n')) {
    const found = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (found === undefined) continue;
    if (open === null) open = found;
    else if (found[0] === open[0] && found.length >= open.length && line.trim() === found)
      open = null;
  }
  return open === null ? text : `${text}\n${open}`;
}

function quote(text: string): string {
  return text
    .split('\n')
    .map(line => (line ? `> ${line}` : '>'))
    .join('\n');
}

function cut(text: string): string {
  if (text.length <= MAX_TOOL_TEXT_LENGTH) return text;
  const rest = text.length - MAX_TOOL_TEXT_LENGTH;
  return `${text.slice(0, MAX_TOOL_TEXT_LENGTH)}\n… ${formatNumber(rest)} more characters`;
}

function formatTokenCounts(counts: TokenCounts): string {
  const parts = [
    `input ${formatTokens(counts.input)}`,
    `output ${formatTokens(counts.output)}`,
    `cache write ${formatTokens(counts.cacheWrite)}`,
    `cache read ${formatTokens(counts.cacheRead)}`,
  ];
  return `${formatTokens(getTokenTotal(counts))} (${parts.join(', ')})`;
}

function buildSummary(run: RunRecord, { hasTokens }: RunExportOptions, now: number): string[] {
  const lines = [
    ['Status', getRunStatusLabel(run.status)],
    ['Trigger', getTriggerLabel(run.trigger)],
    ['Started', new Date(run.startedAt).toUTCString()],
    ['Duration', formatDuration(getRunDurationMs(run, now))],
    ['Agent', run.agent],
    ['Model', run.model],
    ['Turns', run.numTurns === null ? null : String(run.numTurns)],
    ['Tokens', hasTokens && run.tokens !== null ? formatTokenCounts(run.tokens) : null],
  ];
  return lines.flatMap(([label, value]) =>
    value === null || value === undefined ? [] : [`- **${label}:** ${escapeMarkdown(value)}`],
  );
}

function buildItem(item: TranscriptItem, filter: SecretFilter, now: number): string {
  const subagent = 'isSubagent' in item && item.isSubagent ? ' (subagent)' : '';
  return match(item)
    .with({ kind: 'hook' }, hook =>
      [
        `**${getHookLabel(hook.phase)}** ${inlineCode(filter.hide(hook.command))} · exit ${hook.exitCode ?? '?'}`,
        ...(hook.output ? [fence(cut(filter.hide(hook.output)))] : []),
      ].join('\n\n'),
    )
    .with({ kind: 'init' }, init =>
      init.model === null
        ? '_Session started_'
        : `_Session started with ${escapeMarkdown(init.model)}_`,
    )
    .with({ kind: 'model-fallback' }, fallback => {
      const reason = getModelFallbackReasonLabel(fallback.reason);
      const switched = `Switched model from ${escapeMarkdown(fallback.from)} to ${escapeMarkdown(fallback.to)}`;
      return `_${switched}${reason === null ? '' : ` because ${escapeMarkdown(reason)}`}_`;
    })
    .with({ kind: 'text' }, text => {
      const body = closeOpenFence(filter.hide(text.text));
      return subagent ? `_Subagent:_\n\n${body}` : body;
    })
    .with({ kind: 'message' }, message => {
      const label = getMessageLabel(message) ?? 'Sent from the dashboard';
      return `**${label}:**\n\n${quote(filter.hide(message.text))}`;
    })
    .with({ kind: 'tool' }, tool => {
      const isError = tool.result?.isError === true;
      return [
        `**${escapeMarkdown(tool.name)}**${subagent} ${inlineCode(filter.hide(tool.preview))}`,
        `Input:\n\n${fence(cut(filter.hide(formatToolInput(tool))), 'json')}`,
        `${isError ? 'Error' : 'Result'}:\n\n${fence(cut(filter.hide(getToolResultText(tool))))}`,
      ].join('\n\n');
    })
    .with({ kind: 'result' }, result => {
      const duration = formatDuration(result.durationMs);
      const turns = `${result.numTurns ?? '-'} ${getTurnsLabel(result.numTurns)}`;
      return `_${getTranscriptResultLabel(result.isError)} · ${turns} · ${duration}_`;
    })
    .with(
      { kind: 'usage-limit' },
      usageLimit =>
        `_Paused at the ${getUsageLimitLabel(usageLimit.limit)}, ${getUsageLimitPauseLabel(usageLimit, now)}_`,
    )
    .with(
      { kind: 'retry' },
      retry =>
        `_${escapeMarkdown(filter.hide(getRetryStopLabel(retry)))}. ${getRetryNextLabel(retry, now)}_`,
    )
    .exhaustive();
}

function checkIsShown(item: TranscriptItem, { hasToolCalls }: RunExportOptions): boolean {
  return hasToolCalls || !isMatching({ kind: 'tool' }, item);
}

export function buildRunExport(
  { run, transcript }: RunWithTranscript,
  options: RunExportOptions,
  now: number = Date.now(),
): RunExport {
  const filter = new SecretFilter();
  const items = transcript.items.filter(item => checkIsShown(item, options));
  const sections = [
    `# ${escapeMarkdown(run.routine)} · ${run.id}`,
    buildSummary(run, options, now).join('\n'),
    ...(run.error === null ? [] : [`## Error\n\n${fence(filter.hide(run.error))}`]),
    ...(run.resultText === null
      ? []
      : [`## Result\n\n${closeOpenFence(filter.hide(run.resultText))}`]),
    '## Transcript',
    ...(items.length === 0
      ? [`_${getTranscriptEmptyLabel(checkIsRunActive(run))}_`]
      : items.map(item => buildItem(item, filter, now))),
  ];
  return { markdown: `${sections.join('\n\n')}\n`, sections, hiddenSecrets: filter.list() };
}

export function buildRunResultExport(run: RunRecord): RunExport | null {
  if (run.resultText === null) return null;
  const filter = new SecretFilter();
  const markdown = filter.hide(run.resultText);
  return { markdown, sections: [markdown], hiddenSecrets: filter.list() };
}

export function getHiddenSecretsLabel(hiddenSecrets: HiddenSecret[]): string {
  if (hiddenSecrets.length === 0) return 'Checked for API keys and other secrets: none found';
  const total = hiddenSecrets.reduce((sum, { count }) => sum + count, 0);
  const kinds = hiddenSecrets.map(({ label }) => label).join(', ');
  return `Hid ${total} ${total === 1 ? 'secret' : 'secrets'}: ${kinds}`;
}

export function getRunExportFileName(run: Pick<RunRecord, 'routine' | 'id'>, extension: string) {
  return `${run.routine}-${run.id}.${extension}`;
}
