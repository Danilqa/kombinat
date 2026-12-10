import { isMatching, match } from 'ts-pattern';

import type { RunRecord } from '../run/types';
import type { TranscriptItem } from '../transcript/types';

function findAnswerOfReply(reply: TranscriptItem[]): string | null {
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

function findReplyAnswer(items: TranscriptItem[]): string | null {
  const replies: TranscriptItem[][] = [];
  for (const item of items) {
    if (isMatching({ kind: 'message', timing: 'after_run' }, item)) replies.push([]);
    replies.at(-1)?.push(item);
  }
  return replies.map(findAnswerOfReply).findLast(answer => answer !== null) ?? null;
}

export function findLatestAnswer(
  run: Pick<RunRecord, 'resultText' | 'error'>,
  items: TranscriptItem[],
): string | null {
  return findReplyAnswer(items) ?? run.resultText ?? run.error;
}
