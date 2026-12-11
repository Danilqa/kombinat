import { useState, type AnimationEvent } from 'react';
import { isMatching, match } from 'ts-pattern';
import { EmptyState, Markdown, cn } from 'design-system';
import { Box } from 'design-system/primitives';
import type { MessageItem, TextItem, TranscriptItem } from 'domains/transcript/types';
import { checkIsSubagent, getTranscriptEmptyLabel } from 'domains/transcript/utils';
import { FailedRow } from './failed-row';
import { FinishedRow } from './finished-row';
import { HookRow } from './hook-row';
import { InitRow } from './init-row';
import { MessageRow } from './message-row';
import { ModelFallbackRow } from './model-fallback-row';
import { RetryRow } from './retry-row';
import { ToolRow } from './tool-row';
import { UsageLimitRow } from './usage-limit-row';

const ENTER_CLASS_NAME = 'animate-in duration-lg ease-out-quint fade-in slide-in-from-bottom-1';

function checkShowsOnSend(item: TranscriptItem): boolean {
  return isMatching({ kind: 'message', source: 'dashboard' }, item);
}

interface TextRowProps {
  item: TextItem;
}

function TextRow({ item }: TextRowProps) {
  return <Markdown source={item.text} minHeadingLevel={3} />;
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
  sentMessage: MessageItem | null;
  isRunning: boolean;
  // Counts the matches inside closed tool calls, so the search can find them there too.
  search: string;
}

export function TranscriptList({ items, sentMessage, isRunning, search }: TranscriptListProps) {
  // Only events that arrive after the page opens animate in, and only once.
  const [settledKeys, setSettledKeys] = useState(() => new Set(items.map(item => item.key)));

  function settleItem(event: AnimationEvent<HTMLDivElement>, key: string) {
    if (event.target !== event.currentTarget) return;
    setSettledKeys(keys => new Set(keys).add(key));
  }
  if (items.length === 0 && sentMessage === null) {
    return <EmptyState>{getTranscriptEmptyLabel(isRunning)}</EmptyState>;
  }
  return (
    <Box className="space-y-2">
      {items.map(item => (
        <Box
          key={item.key}
          borderSide={checkIsSubagent(item) ? 'left' : undefined}
          border={checkIsSubagent(item) ? 'strong' : undefined}
          className={cn(
            !settledKeys.has(item.key) && !checkShowsOnSend(item) && ENTER_CLASS_NAME,
            checkIsSubagent(item) && 'ml-5 pl-3',
          )}
          onAnimationEnd={event => settleItem(event, item.key)}
        >
          {renderItem(item, isRunning, search)}
        </Box>
      ))}
      {sentMessage && (
        <Box key={sentMessage.key} className={ENTER_CLASS_NAME}>
          <MessageRow item={sentMessage} />
        </Box>
      )}
    </Box>
  );
}
