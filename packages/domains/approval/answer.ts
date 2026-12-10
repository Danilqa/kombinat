import { isMatching, match } from 'ts-pattern';

import type { RunRecord } from '../run/types';
import type { TranscriptItem } from '../transcript/types';
import { parseErrorText } from '../transcript/utils';

function findAnswer(reply: TranscriptItem[]): string | null {
  const result = reply
    .flatMap(item =>
      match(item)
        .with({ kind: 'result' }, found => [found])
        .otherwise(() => []),
    )
    .at(-1);
  if (result === undefined || result.isError) return null;
  if (result.text.trim() !== '') return result.text;
  const texts = reply.flatMap(item =>
    match(item)
      .with({ kind: 'text', isSubagent: false }, ({ text }) => (text.trim() === '' ? [] : [text]))
      .otherwise(() => []),
  );
  return texts.at(-1) ?? null;
}

function splitReplies(items: TranscriptItem[]): TranscriptItem[][] {
  const replies: TranscriptItem[][] = [];
  for (const item of items) {
    if (isMatching({ kind: 'message', timing: 'after_run' }, item)) replies.push([]);
    replies.at(-1)?.push(item);
  }
  return replies;
}

function findLastReplyAnswer(items: TranscriptItem[]): string | null {
  return (
    splitReplies(items)
      .map(findAnswer)
      .findLast(answer => answer !== null) ?? null
  );
}

function findReplyError(reply: TranscriptItem[]): string | null {
  if (findAnswer(reply) !== null) return null;
  const errors = reply.flatMap(item =>
    match(item)
      .with({ kind: 'result', isError: true }, ({ text }) => [text])
      .with({ kind: 'text' }, ({ text }) => parseErrorText(text) ?? [])
      .otherwise(() => []),
  );
  return errors.at(-1) ?? null;
}

export function findLastReplyError(items: TranscriptItem[]): string | null {
  const reply = splitReplies(items).at(-1);
  return reply === undefined ? null : findReplyError(reply);
}

export function findLatestAnswer(
  run: Pick<RunRecord, 'resultText' | 'error'>,
  items: TranscriptItem[],
): string | null {
  return findLastReplyAnswer(items) ?? run.resultText ?? run.error;
}
