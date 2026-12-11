import { useDeferredValue, useOptimistic, useRef } from 'react';
import {
  FindBar,
  Spinner,
  useDebouncedValue,
  useStickToBottom,
  useTextSearch,
} from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { getAgentLabel } from 'domains/agent/utils';
import {
  buildSentMessage,
  checkCanMessageRun,
  checkHasSentMessageArrived,
  type SentMessage,
} from 'domains/run/messages';
import { checkIsRunActive } from 'domains/run/status';
import type { RunMessage, RunWithTranscript } from 'domains/run/types';
import { TranscriptList } from '@web-app/domains/transcript/components';
import { RunMessageForm } from './run-message-form';

const SEARCH_DELAY_MS = 150;

interface RunChatProps extends RunWithTranscript {
  searchValue: string | null;
  onSearchValueChange: (value: string) => void;
  onSearchClose: () => void;
}

export function RunChat({
  run,
  transcript,
  searchValue,
  onSearchValueChange,
  onSearchClose,
}: RunChatProps) {
  const [sending, setSending] = useOptimistic<SentMessage | null>(null);
  const sentMessage =
    sending === null || checkHasSentMessageArrived(transcript.items, sending) ? null : sending.item;
  const stickToBottom = useStickToBottom(transcript.eventCount + Number(sentMessage !== null));
  const transcriptRef = useRef<HTMLDivElement>(null);
  const debouncedSearch = useDebouncedValue(searchValue?.trim() ?? '', SEARCH_DELAY_MS);
  const search = useDeferredValue(searchValue === null ? '' : debouncedSearch);
  const textSearch = useTextSearch(transcriptRef, search);

  function showSentMessage(message: RunMessage) {
    stickToBottom();
    setSending(buildSentMessage(run, message, transcript.items));
  }

  return (
    <Box className="space-y-6">
      {searchValue !== null && (
        <HStack surface="page" justify="end" className="sticky top-below-headers z-sticky py-2">
          <FindBar
            label="Search the transcript"
            value={searchValue}
            matchCount={search === searchValue.trim() ? textSearch.count : null}
            current={textSearch.current}
            onValueChange={onSearchValueChange}
            onMove={textSearch.move}
            onClose={onSearchClose}
          />
        </HStack>
      )}
      <Box ref={transcriptRef}>
        <TranscriptList
          items={transcript.items}
          sentMessage={sentMessage}
          isRunning={checkIsRunActive(run)}
          search={search}
        />
      </Box>
      {run.replyPid !== null && (
        <HStack role="status" variant="body-sm" tone="muted" align="center" gap="2">
          <Spinner />
          {getAgentLabel(run.agent)} is replying
        </HStack>
      )}
      <Box surface="fade-up" className="sticky bottom-0 z-raised pb-above-dock pt-6">
        {checkCanMessageRun(run) ? (
          <RunMessageForm run={run} onSend={showSentMessage} onSent={stickToBottom} />
        ) : (
          <Text as="p" variant="body-sm" tone="muted">
            This run has no agent session to continue.
          </Text>
        )}
      </Box>
    </Box>
  );
}
