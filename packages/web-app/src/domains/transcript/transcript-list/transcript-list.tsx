import { ChevronRight, CircleAlert, CircleCheck, Loader, X } from 'lucide-react';
import { useState } from 'react';
import { isMatching, match } from 'ts-pattern';

import { CodeBlock, Collapsible, EmptyState, Icon, Markdown, cn } from 'design-system';
import { Box, Grid, HStack, Text, VStack } from 'design-system/primitives';
import { getUsageLimitLabel } from 'domains/agent/plan-usage';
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
  getUsageLimitPauseLabel,
} from 'domains/transcript/utils';
import { formatDuration } from 'utils/date-time';

interface HookRowProps {
  item: HookItem;
}

function HookRow({ item }: HookRowProps) {
  return (
    <Text as="div" variant="body-sm" tone="muted" className="space-y-2">
      <HStack isWrapping align="baseline" gapX="3" gapY="1">
        <Text variant="body" weight="medium" tone="fg">
          {getHookLabel(item.phase)}
        </Text>
        <Text font="mono" className="min-w-0 wrap-anywhere">
          {item.command}
        </Text>
        <Text font="mono" isNumeric tone={item.exitCode !== 0 ? 'negative' : undefined}>
          exit {item.exitCode ?? '?'}
        </Text>
      </HStack>
      {item.output && (
        <CodeBlock label="Hook output" className="max-h-60">
          {item.output}
        </CodeBlock>
      )}
    </Text>
  );
}

interface InitRowProps {
  item: InitItem;
}

function InitRow({ item }: InitRowProps) {
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="fg">
        Session started
      </Text>
      {item.model !== null && (
        <Text font="mono" className="min-w-0 wrap-anywhere">
          {item.model}
        </Text>
      )}
      {item.cwd !== null && (
        <Text font="mono" className="min-w-0 wrap-anywhere">
          {item.cwd}
        </Text>
      )}
      {item.toolCount !== null && <Text isNumeric>{item.toolCount} tools</Text>}
      {item.permissionMode !== null && (
        <Text>
          permission mode <Text font="mono">{item.permissionMode}</Text>
        </Text>
      )}
    </HStack>
  );
}

interface ModelFallbackRowProps {
  item: ModelFallbackItem;
}

function ModelFallbackRow({ item }: ModelFallbackRowProps) {
  const reason = getModelFallbackReasonLabel(item.reason);
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="warning">
        Switched model
      </Text>
      <Text font="mono" className="min-w-0 wrap-anywhere">
        {item.from} → <Text tone="fg">{item.to}</Text>
      </Text>
      {reason !== null && <Text>because {reason}</Text>}
    </HStack>
  );
}

interface UsageLimitRowProps {
  item: UsageLimitItem;
}

function UsageLimitRow({ item }: UsageLimitRowProps) {
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="info">
        Paused at the {getUsageLimitLabel(item.limit)}
      </Text>
      <Text isNumeric>{getUsageLimitPauseLabel(item)}</Text>
    </HStack>
  );
}

interface RetryRowProps {
  item: RetryItem;
}

function RetryRow({ item }: RetryRowProps) {
  return (
    <HStack variant="body-sm" tone="muted" isWrapping align="baseline" className="gap-x-3 gap-y-1">
      <Text variant="body" weight="medium" tone="info" className="min-w-0 wrap-anywhere">
        {getRetryStopLabel(item)}
      </Text>
      <Text isNumeric>{getRetryNextLabel(item)}</Text>
    </HStack>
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
    <VStack align="end" gap="1.5" className="pt-6">
      {label !== null && (
        <Text as="p" variant="caption" tone="muted">
          {label}
        </Text>
      )}
      <Box
        as="p"
        radius="bubble"
        borderSide="all"
        border={item.isQueued ? 'strong' : 'transparent'}
        isDashed={item.isQueued}
        surface={item.isQueued ? 'transparent' : 'overlay'}
        variant="body"
        tone={item.isQueued ? 'secondary' : 'fg'}
        className="max-w-bubble px-4 py-2.5 wrap-anywhere whitespace-pre-wrap"
      >
        {isMatching({ source: 'dashboard' }, item) && <Text className="sr-only">You wrote: </Text>}
        {item.text}
      </Box>
    </VStack>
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
        <HStack
          type="button"
          as="button"
          radius="sm"
          font="mono"
          variant="body-sm"
          tone="muted"
          align="center"
          gap="2"
          className="group min-h-7 w-full text-left"
        >
          <Icon
            icon={ChevronRight}
            size="sm"
            tone="faint"
            hoverTone="muted"
            openTone="muted"
            className="shrink-0 transition-[rotate,color] duration-md ease-out-quint group-data-[state=open]:rotate-90"
          />
          <Text
            weight="medium"
            tone="secondary"
            groupHoverTone="fg"
            className="min-w-0 wrap-anywhere transition-colors"
          >
            {item.name}
          </Text>
          {/* Search skips this cut-off line and finds its text in the input, which it opens. */}
          <Text
            data-search-skip
            groupHoverTone="secondary"
            className="min-w-0 flex-1 truncate transition-colors"
          >
            {item.preview}
          </Text>
          {hasError && (
            <>
              <Icon icon={CircleAlert} size="sm" tone="negative" className="shrink-0" />
              <Text className="sr-only">Failed</Text>
            </>
          )}
          {isPending && !item.result && (
            <>
              <Icon icon={Loader} size="sm" spin="regular" tone="muted" className="shrink-0" />
              <Text className="sr-only">In progress</Text>
            </>
          )}
        </HStack>
      </Collapsible.Trigger>
      {/* Search counts the matches of a closed tool call from here and opens it to show one. */}
      <Collapsible.Content data-search-matches={searchMatchCount}>
        <Box className="pt-1 pb-3">
          <Box borderSide="left" border="strong" className="ml-1.75 space-y-3 pl-4">
            <Box>
              <Text data-search-skip as="div" variant="eyebrow" className="mb-1.5">
                Input
              </Text>
              <CodeBlock label="Tool input" className="max-h-80">
                {formatToolInput(item)}
              </CodeBlock>
            </Box>
            <Box>
              <Text data-search-skip as="div" variant="eyebrow" className="mb-1.5">
                {hasError ? 'Error' : 'Result'}
              </Text>
              <CodeBlock
                label={hasError ? 'Tool error' : 'Tool result'}
                tone={hasError ? 'negative' : 'default'}
                className="max-h-96"
              >
                {getToolResultText(item)}
              </CodeBlock>
            </Box>
          </Box>
        </Box>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

interface FinishedRowProps {
  item: ResultItem;
}

function FinishedRow({ item }: FinishedRowProps) {
  return (
    <HStack
      variant="body-sm"
      tone="muted"
      isWrapping
      align="center"
      className="gap-x-2 gap-y-1 py-1"
    >
      <Icon
        icon={CircleCheck}
        size="sm"
        tone="positive"
        className="shrink-0 animate-in duration-lg ease-out-quint zoom-in-50 fade-in"
      />
      <Text tone="secondary">{getTranscriptResultLabel(false)}</Text>
      <Text aria-hidden="true" tone="faint">
        ·
      </Text>
      <Text isNumeric>
        {item.numTurns ?? '-'} {getTurnsLabel(item.numTurns)}
      </Text>
      <Text aria-hidden="true" tone="faint">
        ·
      </Text>
      <Text isNumeric>{formatDuration(item.durationMs)}</Text>
    </HStack>
  );
}

interface FailedRowProps {
  item: ResultItem;
}

function FailedRow({ item }: FailedRowProps) {
  return (
    <HStack
      radius="lg"
      surface="negative-soft"
      variant="body"
      tone="secondary"
      isWrapping
      align="center"
      className="gap-x-4 gap-y-1 px-4 py-3"
    >
      <HStack as="span" weight="medium" tone="negative" align="center" gap="2">
        <Grid
          as="span"
          radius="full"
          surface="negative"
          tone="page"
          className="size-4 animate-in place-items-center duration-lg ease-out-quint zoom-in-50 fade-in"
        >
          <Icon icon={X} size="2xs" weight="bold" />
        </Grid>
        {getTranscriptResultLabel(true)}
      </HStack>
      <Text isNumeric>
        <Text weight="medium" tone="fg">
          {item.numTurns ?? '-'}
        </Text>{' '}
        {getTurnsLabel(item.numTurns)}
      </Text>
      <Text weight="medium" tone="fg" isNumeric>
        {formatDuration(item.durationMs)}
      </Text>
    </HStack>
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
    <Box className="space-y-2">
      {items.map(item => (
        <Box
          key={item.key}
          borderSide={checkIsSubagent(item) ? 'left' : undefined}
          border={checkIsSubagent(item) ? 'strong' : undefined}
          className={cn(
            !initialKeys.has(item.key) &&
              'animate-in duration-lg ease-out-quint fade-in slide-in-from-bottom-1',
            checkIsSubagent(item) && 'ml-5 pl-3',
          )}
        >
          {renderItem(item, isRunning, search)}
        </Box>
      ))}
    </Box>
  );
}
