import { isMatching, match } from 'ts-pattern';

import { formatDuration } from 'utils/date-time';
import { closeOpenFence, escapeMarkdown, fence, quote, toInlineCode } from 'utils/markdown';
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
import { SecretFilter, type HiddenSecret } from './secrets';
import type { RunRecord, RunWithTranscript, TokenCounts } from './types';

// Long tool inputs and results are mostly file contents and logs, which bury the steps a reader came for.
const MAX_TOOL_TEXT_LENGTH = 4000;

export interface RunExportOptions {
  hasToolCalls: boolean;
  hasTokens: boolean;
}

export interface RunExport {
  markdown: string;
  // The blocks the Markdown is made of, each whole. A long run is converted a few of them at a time.
  sections: string[];
  // What was taken out of the text before it could be shared, most often first.
  hiddenSecrets: HiddenSecret[];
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
        `**${getHookLabel(hook.phase)}** ${toInlineCode(filter.hide(hook.command))} · exit ${hook.exitCode ?? '?'}`,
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
        `**${escapeMarkdown(tool.name)}**${subagent} ${toInlineCode(filter.hide(tool.preview))}`,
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

export function getRunExportFileName(run: Pick<RunRecord, 'routine' | 'id'>, extension: string) {
  return `${run.routine}-${run.id}.${extension}`;
}
