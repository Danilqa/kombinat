import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { TranscriptItem } from '../transcript/types';
import { toErrorText } from '../transcript/utils';
import { findLastReplyError } from './answer';

const toMessage = (key: string): TranscriptItem => ({
  kind: 'message',
  key,
  text: 'Drop #492',
  source: 'dashboard',
  timing: 'after_run',
  isQueued: false,
});

const toResult = (key: string, text: string, isError = false): TranscriptItem => ({
  kind: 'result',
  key,
  text,
  isError,
  costUsd: null,
  numTurns: 1,
  durationMs: 900,
});

const toErrorItem = (key: string, error: string): TranscriptItem => ({
  kind: 'text',
  key,
  text: toErrorText(error),
  isSubagent: false,
});

const RUN = [toResult('result-0', 'Opened #491 and #492.')];

test('a run without a reply has no reply error', () => {
  assert.equal(findLastReplyError(RUN), null);
});

test('the last reply that failed or answered with an error gives its error', () => {
  assert.equal(
    findLastReplyError([...RUN, toMessage('reply-0'), toErrorItem('reply-0-error', 'no claude')]),
    'no claude',
  );
  assert.equal(
    findLastReplyError([
      ...RUN,
      toMessage('reply-0'),
      toResult('reply-0-result', 'API Error', true),
    ]),
    'API Error',
  );
});

test('a later reply that answers clears the error of the one before', () => {
  assert.equal(
    findLastReplyError([
      ...RUN,
      toMessage('reply-0'),
      toErrorItem('reply-0-error', 'no claude'),
      toMessage('reply-1'),
      toResult('reply-1-result', 'Opened #491.'),
    ]),
    null,
  );
});
