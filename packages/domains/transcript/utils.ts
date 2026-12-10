import { isMatching, match, P } from 'ts-pattern';

import { formatClockOrDayTime } from 'utils/date-time';
import { countSearchMatches } from 'utils/search';

import type {
  HookPhase,
  MessageItem,
  RetryItem,
  ToolItem,
  Transcript,
  TranscriptItem,
  UsageLimitItem,
} from './types';

const PREVIEW_LENGTH = 160;
const ERROR_TEXT_PREFIX = '**Error:** ';

export function toPreview(value: string): string {
  const firstLine = value.split('\n')[0] ?? '';
  return firstLine.length > PREVIEW_LENGTH
    ? `${firstLine.slice(0, PREVIEW_LENGTH - 1)}…`
    : firstLine;
}

export function getAgentCwd(transcript: Transcript): string | null {
  const init = transcript.items.find(item => isMatching({ kind: 'init' }, item));
  return isMatching({ kind: 'init', cwd: P.string }, init) ? init.cwd : null;
}

export function checkIsSubagent(item: TranscriptItem): boolean {
  return 'isSubagent' in item && item.isSubagent;
}

export function formatToolInput(item: ToolItem): string {
  return item.input === undefined ? '' : JSON.stringify(item.input, null, 2);
}

export function getToolResultText(item: ToolItem): string {
  return item.result ? item.result.content || '(empty)' : 'No result yet';
}

// The collapsed row shows the name, so only the input and result hold matches that it hides.
export function countToolSearchMatches(item: ToolItem, search: string): number {
  return (
    countSearchMatches(formatToolInput(item), search) +
    countSearchMatches(getToolResultText(item), search)
  );
}

export function getTranscriptEmptyLabel(isRunning: boolean): string {
  return isRunning ? 'Waiting for the first events…' : 'No transcript events.';
}

export function getTranscriptResultLabel(isError: boolean): string {
  return isError ? 'Finished with error' : 'Finished';
}

export function getTurnsLabel(numTurns: number | null): string {
  return numTurns === 1 ? 'turn' : 'turns';
}

export function getModelFallbackReasonLabel(reason: string | null): string | null {
  if (reason === null) return null;
  return match(reason)
    .with('model_not_found', () => 'the model is not available')
    .with('permission_denied', () => 'the account has no access to the model')
    .with('overloaded', () => 'the model is overloaded')
    .with('server_error', () => 'the server returned errors')
    .with('model_blocked', () => 'the model is turned off')
    .with('last_resort', () => 'the model failed')
    .otherwise(() => reason);
}

export function getHookLabel(phase: HookPhase): string {
  return match(phase)
    .with('check', () => 'Check')
    .with('poll', () => 'Poll')
    .with('before', () => 'Before hook')
    .with('after', () => 'After hook')
    .exhaustive();
}

// Messages from the dashboard are the reader's own, so they get a label only for when the agent reads them.
export function getMessageLabel(
  message: Pick<MessageItem, 'source' | 'timing' | 'isQueued'>,
): string | null {
  return match(message)
    .with({ source: 'webhook' }, () => 'From a webhook')
    .with({ source: 'poll' }, () => 'From a poll')
    .with({ isQueued: true, timing: 'while_working' }, () => 'Waits for its next step')
    .with({ isQueued: true, timing: 'after_run' }, () => 'Waits for the run to end')
    .with({ timing: 'while_working' }, () => 'Sent while it worked')
    .otherwise(() => null);
}

export function getUsageLimitPauseLabel(item: UsageLimitItem, now: number = Date.now()): string {
  const at = (iso: string) => formatClockOrDayTime(iso, now);
  const end = match(item.end)
    .with(null, () => `continues at ${at(item.continuesAt)} when it resets`)
    .with({ outcome: 'continued' }, ({ at: endedAt }) => `continued at ${at(endedAt)}`)
    .with({ outcome: 'stopped' }, ({ at: endedAt }) => `stopped waiting at ${at(endedAt)}`)
    .exhaustive();
  return `${at(item.stoppedAt)}, ${end}`;
}

export function getRetryStopLabel({
  attempt,
  error,
}: Pick<RetryItem, 'attempt' | 'error'>): string {
  return `Attempt ${attempt - 1} stopped: ${toPreview(error)}`;
}

export function getRetryNextLabel(item: RetryItem, now: number = Date.now()): string {
  const at = (iso: string) => formatClockOrDayTime(iso, now);
  const next = `attempt ${item.attempt}`;
  return match(item.end)
    .with(null, () =>
      item.continuesSession
        ? `${next} continues the session at ${at(item.continuesAt)}`
        : `${next} starts over at ${at(item.continuesAt)}`,
    )
    .with({ outcome: 'retried' }, ({ at: endedAt }) =>
      item.continuesSession
        ? `${next} continued the session at ${at(endedAt)}`
        : `${next} started over at ${at(endedAt)}`,
    )
    .with({ outcome: 'stopped' }, ({ at: endedAt }) => `stopped retrying at ${at(endedAt)}`)
    .exhaustive();
}

export function toErrorText(error: string): string {
  return `${ERROR_TEXT_PREFIX}${error}`;
}

export function parseErrorText(text: string): string | null {
  return text.startsWith(ERROR_TEXT_PREFIX) ? text.slice(ERROR_TEXT_PREFIX.length) : null;
}
