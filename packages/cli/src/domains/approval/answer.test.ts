import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { makeRunRecord } from 'domains/run/mocks';
import type { RunRecord } from 'domains/run/types';

import { readReviewedAnswer } from './answer';

const readAnswer = (run: RunRecord) => readReviewedAnswer(run).answer;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-test-'));

const INIT = { type: 'system', subtype: 'init', model: 'claude-opus-5-5', cwd: '/repo' };
const toResult = (result: string, isError = false) => ({
  type: 'result',
  result,
  is_error: isError,
  num_turns: 1,
  duration_ms: 900,
});
const toMessage = (text: string) => ({ type: 'message', text });

function writeRun(name: string, events: object[], overrides: Partial<RunRecord> = {}): RunRecord {
  const logFile = path.join(tmp, `${name}.jsonl`);
  fs.writeFileSync(logFile, events.map(event => `${JSON.stringify(event)}\n`).join(''));
  return makeRunRecord({
    status: 'succeeded',
    resultText: 'Opened #491 and #492.',
    logFile,
    ...overrides,
  });
}

test('without a reply the answer is the result of the run, or its error', () => {
  const events = [INIT, toResult('Opened #491 and #492.')];
  assert.equal(readAnswer(writeRun('no-reply', events)), 'Opened #491 and #492.');
  assert.equal(
    readAnswer(writeRun('failed', [INIT], { status: 'failed', resultText: null, error: 'Exit 1' })),
    'Exit 1',
  );
  assert.equal(readAnswer(writeRun('empty-log', [], { resultText: null, error: null })), null);
});

test('after replies the answer is the result of the last one', () => {
  const events = [
    INIT,
    toResult('Opened #491 and #492.'),
    toMessage('Drop #492'),
    INIT,
    toResult('Opened #491.'),
    toMessage('Name it after the bug'),
    INIT,
    toResult('Opened #491, Fix the date parser.'),
  ];
  assert.equal(readAnswer(writeRun('replied', events)), 'Opened #491, Fix the date parser.');
});

test('a reply that failed or answered with an error leaves the answer before it', () => {
  const failed = [INIT, toResult('Opened #491 and #492.'), toMessage('Drop #492')];
  assert.equal(
    readAnswer(
      writeRun('reply-error', [...failed, { type: 'reply_error', error: 'claude not found' }]),
    ),
    'Opened #491 and #492.',
  );
  assert.equal(
    readAnswer(writeRun('reply-is-error', [...failed, INIT, toResult('API Error', true)])),
    'Opened #491 and #492.',
  );
  assert.equal(
    readAnswer(
      writeRun('second-reply-error', [
        ...failed,
        INIT,
        toResult('Opened #491.'),
        toMessage('Name it after the bug'),
        { type: 'reply_error', error: 'claude not found' },
      ]),
    ),
    'Opened #491.',
  );
});

test('a codex reply answers in its last message, since its result carries no text', () => {
  const toCodexTurn = (text: string) => [
    { type: 'thread.started', thread_id: 'thread-1' },
    { type: 'item.completed', item: { id: 'item_0', type: 'agent_message', text } },
    { type: 'turn.completed', usage: { input_tokens: 10, output_tokens: 5 } },
  ];
  const events = [
    ...toCodexTurn('Opened #491 and #492.'),
    toMessage('Drop #492'),
    ...toCodexTurn('Opened #491 only.'),
  ];
  assert.equal(
    readAnswer(writeRun('codex-replied', events, { agent: 'codex' })),
    'Opened #491 only.',
  );
});

test('the answer follows the log as a reply adds to it', () => {
  const run = writeRun('growing', [INIT, toResult('Opened #491 and #492.')]);
  assert.equal(readAnswer(run), 'Opened #491 and #492.');
  fs.appendFileSync(
    run.logFile,
    [toMessage('Drop #492'), INIT, toResult('Opened #491.')]
      .map(event => `${JSON.stringify(event)}\n`)
      .join(''),
  );
  assert.equal(readAnswer(run), 'Opened #491.');
});

test('a waiting review shows the error of the last reply until a later reply answers', () => {
  const asked = [INIT, toResult('Opened #491 and #492.'), toMessage('Drop #492')];
  const readError = (name: string, events: object[]) =>
    readReviewedAnswer(writeRun(name, events)).replyError;

  assert.equal(readError('error-none', [INIT, toResult('Opened #491 and #492.')]), null);
  assert.equal(
    readError('error-reply', [...asked, { type: 'reply_error', error: 'claude not found' }]),
    'claude not found',
  );
  assert.equal(
    readError('error-result', [...asked, INIT, toResult('API Error', true)]),
    'API Error',
  );
  assert.equal(
    readError('error-then-answer', [
      ...asked,
      { type: 'reply_error', error: 'claude not found' },
      toMessage('Drop #492'),
      INIT,
      toResult('Opened #491.'),
    ]),
    null,
  );
});
