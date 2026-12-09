import { ChevronRight, CircleAlert, CircleCheck, Loader, X } from 'lucide-react';
import { useState } from 'react';
import { isMatching, match } from 'ts-pattern';

import { CodeBlock, Collapsible, EmptyState, Markdown, cn, Icon } from 'design-system';
import type {
  HookItem,
  InitItem,
  MessageItem,
  ModelFallbackItem,
  ResultItem,
  RetryItem,
  TextItem,
  ToolItem,
  TranscriptItem,
  UsageLimitItem,
} from 'domains/transcript/types';
import {
  checkIsSubagent,
  countToolSearchMatches,
  formatToolInput,
  getHookLabel,
  getMessageLabel,
  getModelFallbackReasonLabel,
  getRetryNextLabel,
  getRetryStopLabel,
  getTranscriptEmptyLabel,
  getToolResultText,
  getTranscriptResultLabel,
  getTurnsLabel,
  getUsageLimitLabel,
  getUsageLimitPauseLabel,
} from 'domains/transcript/utils';
import { formatDuration } from 'utils/date-time';

interface HookRowProps {
  item: HookItem;
}

function HookRow({ item }: HookRowProps) {
  return (
    <div className="space-y-2 text-body-sm text-fg-muted">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-body font-medium text-fg">{getHookLabel(item.phase)}</span>
        <span className="min-w-0 font-mono wrap-anywhere">{item.command}</span>
        <span className={cn('font-mono tabular-nums', item.exitCode !== 0 && 'text-negative')}>
          exit {item.exitCode ?? '?'}
        </span>
      </div>
      {item.output && (
        <CodeBlock label="Hook output" className="max-h-60">
          {item.output}
        </CodeBlock>
      )}
    </div>
  );
}

interface InitRowProps {
  item: InitItem;
}

function InitRow({ item }: InitRowProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-body-sm text-fg-muted">
      <span className="text-body font-medium text-fg">Session started</span>
      {item.model !== null && <span className="min-w-0 font-mono wrap-anywhere">{item.model}</span>}
      {item.cwd !== null && <span className="min-w-0 font-mono wrap-anywhere">{item.cwd}</span>}
      {item.toolCount !== null && <span className="tabular-nums">{item.toolCount} tools</span>}
      {item.permissionMode !== null && (
        <span>
          permission mode <span className="font-mono">{item.permissionMode}</span>
        </span>
      )}
    </div>
  );
}

interface ModelFallbackRowProps {
  item: ModelFallbackItem;
}

function ModelFallbackRow({ item }: ModelFallbackRowProps) {
  const reason = getModelFallbackReasonLabel(item.reason);
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-body-sm text-fg-muted">
      <span className="text-body font-medium text-warning">Switched model</span>
      <span className="min-w-0 font-mono wrap-anywhere">
        {item.from} → <span className="text-fg">{item.to}</span>
      </span>
      {reason !== null && <span>because {reason}</span>}
    </div>
  );
}

interface UsageLimitRowProps {
  item: UsageLimitItem;
}

function UsageLimitRow({ item }: UsageLimitRowProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-body-sm text-fg-muted">
      <span className="text-body font-medium text-info">
        Paused at the {getUsageLimitLabel(item.limit)}
      </span>
      <span className="tabular-nums">{getUsageLimitPauseLabel(item)}</span>
    </div>
  );
}

interface RetryRowProps {
  item: RetryItem;
}

function RetryRow({ item }: RetryRowProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-body-sm text-fg-muted">
      <span className="min-w-0 text-body font-medium wrap-anywhere text-info">
        {getRetryStopLabel(item)}
      </span>
      <span className="tabular-nums">{getRetryNextLabel(item)}</span>
    </div>
  );
}

interface TextRowProps {
  item: TextItem;
}

function TextRow({ item }: TextRowProps) {
  return <Markdown source={item.text} minHeadingLevel={3} />;
}

interface MessageRowProps {
  item: MessageItem;
}

function MessageRow({ item }: MessageRowProps) {
  const label = getMessageLabel(item);
  return (
    <div className="flex flex-col items-end gap-1.5 pt-6">
      {label !== null && <p className="text-caption text-fg-muted">{label}</p>}
      <p
        className={cn(
          'max-w-[85%] rounded-2xl rounded-br-md border border-transparent bg-overlay px-4 py-2.5 text-body wrap-anywhere whitespace-pre-wrap text-fg',
          item.isQueued && 'border-dashed border-line-strong bg-transparent text-fg-secondary',
        )}
      >
        {isMatching({ source: 'dashboard' }, item) && <span className="sr-only">You wrote: </span>}
        {item.text}
      </p>
    </div>
  );
}

interface ToolRowProps {
  item: ToolItem;
  isPending: boolean;
  search: string;
}

function ToolRow({ item, isPending, search }: ToolRowProps) {
  const hasError = item.result?.isError === true;
  const searchMatchCount = countToolSearchMatches(item, search);
  return (
    <Collapsible.Root>
      <Collapsible.Trigger asChild>
        <button
          type="button"
          className="group flex min-h-7 w-full items-center gap-2 rounded-sm text-left font-mono text-body-sm text-fg-muted"
        >
          <Icon
            icon={ChevronRight}
            size="sm"
            tone="faint"
            hoverTone="muted"
            openTone="muted"
            className="shrink-0 transition-[rotate,color] duration-md ease-out-quint group-data-[state=open]:rotate-90"
          />
          <span className="min-w-0 font-medium wrap-anywhere text-fg-secondary transition-colors group-hover:text-fg">
            {item.name}
          </span>
          {/* Search skips this cut-off line and finds its text in the input, which it opens. */}
          <span
            data-search-skip
            className="min-w-0 flex-1 truncate transition-colors group-hover:text-fg-secondary"
          >
            {item.preview}
          </span>
          {hasError && (
            <>
              <Icon icon={CircleAlert} size="sm" tone="negative" className="shrink-0" />
              <span className="sr-only">Failed</span>
            </>
          )}
          {isPending && !item.result && (
            <>
              <Icon icon={Loader} size="sm" spin="regular" tone="muted" className="shrink-0" />
              <span className="sr-only">In progress</span>
            </>
          )}
        </button>
      </Collapsible.Trigger>
      {/* Search counts the matches of a closed tool call from here and opens it to show one. */}
      <Collapsible.Content data-search-matches={searchMatchCount}>
        <div className="pt-1 pb-3">
          <div className="ml-1.75 space-y-3 border-l border-line-strong pl-4">
            <div>
              <div data-search-skip className="mb-1.5 eyebrow">
                Input
              </div>
              <CodeBlock label="Tool input" className="max-h-80">
                {formatToolInput(item)}
              </CodeBlock>
            </div>
            <div>
              <div data-search-skip className="mb-1.5 eyebrow">
                {hasError ? 'Error' : 'Result'}
              </div>
              <CodeBlock
                label={hasError ? 'Tool error' : 'Tool result'}
                tone={hasError ? 'negative' : 'default'}
                className="max-h-96"
              >
                {getToolResultText(item)}
              </CodeBlock>
            </div>
          </div>
        </div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

interface FinishedRowProps {
  item: ResultItem;
}

function FinishedRow({ item }: FinishedRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1 text-body-sm text-fg-muted">
      <Icon
        icon={CircleCheck}
        size="sm"
        tone="positive"
        className="shrink-0 animate-in duration-lg ease-out-quint zoom-in-50 fade-in"
      />
      <span className="text-fg-secondary">{getTranscriptResultLabel(false)}</span>
      <span aria-hidden="true" className="text-fg-faint">
        ·
      </span>
      <span className="tabular-nums">
        {item.numTurns ?? '-'} {getTurnsLabel(item.numTurns)}
      </span>
      <span aria-hidden="true" className="text-fg-faint">
        ·
      </span>
      <span className="tabular-nums">{formatDuration(item.durationMs)}</span>
    </div>
  );
}

interface FailedRowProps {
  item: ResultItem;
}

function FailedRow({ item }: FailedRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-negative-soft px-4 py-3 text-body text-fg-secondary">
      <span className="flex items-center gap-2 font-medium text-negative">
        <span className="grid size-4 animate-in place-items-center rounded-full bg-negative text-page duration-lg ease-out-quint zoom-in-50 fade-in">
          <Icon icon={X} size="2xs" weight="bold" />
        </span>
        {getTranscriptResultLabel(true)}
      </span>
      <span className="tabular-nums">
        <span className="font-medium text-fg">{item.numTurns ?? '-'}</span>{' '}
        {getTurnsLabel(item.numTurns)}
      </span>
      <span className="font-medium text-fg tabular-nums">{formatDuration(item.durationMs)}</span>
    </div>
  );
}

function renderItem(item: TranscriptItem, isRunning: boolean, search: string) {
  return match(item)
    .with({ kind: 'hook' }, hook => <HookRow item={hook} />)
    .with({ kind: 'init' }, init => <InitRow item={init} />)
    .with({ kind: 'model-fallback' }, fallback => <ModelFallbackRow item={fallback} />)
    .with({ kind: 'text' }, text => <TextRow item={text} />)
    .with({ kind: 'message' }, message => <MessageRow item={message} />)
    .with({ kind: 'tool' }, tool => <ToolRow item={tool} isPending={isRunning} search={search} />)
    .with({ kind: 'result', isError: true }, result => <FailedRow item={result} />)
    .with({ kind: 'result', isError: false }, result => <FinishedRow item={result} />)
    .with({ kind: 'usage-limit' }, usageLimit => <UsageLimitRow item={usageLimit} />)
    .with({ kind: 'retry' }, retry => <RetryRow item={retry} />)
    .exhaustive();
}

interface TranscriptListProps {
  items: TranscriptItem[];
  isRunning: boolean;
  // Counts the matches inside closed tool calls, so the search can find them there too.
  search: string;
}

export function TranscriptList({ items, isRunning, search }: TranscriptListProps) {
  // Only events that arrive after the page opens animate in, not the whole transcript.
  const [initialKeys] = useState(() => new Set(items.map(item => item.key)));
  if (items.length === 0) return <EmptyState>{getTranscriptEmptyLabel(isRunning)}</EmptyState>;
  return (
    <div className="space-y-2">
      {items.map(item => (
        <div
          key={item.key}
          className={cn(
            !initialKeys.has(item.key) &&
              'animate-in duration-lg ease-out-quint fade-in slide-in-from-bottom-1',
            checkIsSubagent(item) && 'ml-5 border-l border-line-strong pl-3',
          )}
        >
          {renderItem(item, isRunning, search)}
        </div>
      ))}
    </div>
  );
}
