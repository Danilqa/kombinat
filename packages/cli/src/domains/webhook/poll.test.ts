import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-test-'));
const routinesDir = path.join(tmp, 'routines');
const stateDir = path.join(tmp, 'state');
const itemsFile = path.join(tmp, 'items.jsonl');
process.env['KOMBINAT_ROUTINES_DIR'] = routinesDir;
process.env['KOMBINAT_STATE_DIR'] = stateDir;
fs.mkdirSync(routinesDir);

const {
  checkIsPollDue,
  mergeSeenIds,
  parsePollOutput,
  pollWebhooks,
  readPollState,
  UNLISTED_SEEN_LIMIT,
} = await import('./poll');
const { listWebhookCalls } = await import('./call-log');
const { receiveWebhook } = await import('./receive');
const { countQueuedWebhooks, enqueueWebhook, WEBHOOK_QUEUE_LIMIT } = await import('./queue');
const { makeWebhook } = await import('./mocks');
const { getRoutine } = await import('../routine/storage');
const { writeRunRecord } = await import('../run/storage');
const { makeRunRecord } = await import('domains/run/mocks');

function addRoutine(name: string, poll = `cat ${itemsFile}`): RoutineName {
  fs.writeFileSync(
    path.join(routinesDir, `${name}.md`),
    `---\nname: ${name}\ncwd: /tmp\nagent: command\ncommand: "true"\nwebhookPoll: ${poll}\n---\nHello`,
  );
  return routineNameSchema.parse(name);
}

function poll(name: RoutineName, now = new Date()): Promise<string | null> {
  const routine = getRoutine(name);
  assert.ok(routine.webhookPoll);
  return pollWebhooks(routine, routine.webhookPoll, now);
}

function listItems(...items: unknown[]): void {
  fs.writeFileSync(itemsFile, items.map(item => JSON.stringify(item)).join('\n'));
}

function keepRunning(name: RoutineName): void {
  writeRunRecord(
    makeRunRecord({
      id: runIdSchema.parse('busy'),
      routine: name,
      status: 'running',
      pid: process.pid,
    }),
  );
}

function countRunLogs(name: RoutineName): number {
  const dir = path.join(stateDir, 'runs', name);
  return fs.readdirSync(dir).filter(entry => entry.endsWith('.jsonl')).length;
}

test('each line is an item, and its body is what the agent gets', () => {
  const output = [
    '{"id":"pr-1","body":"Review PR 1"}',
    '',
    '{"id":2,"body":{"number":2}}',
    ' {"id":"pr-3","title":"Fix"} ',
    '{"id":"pr-4","body":"Again","conversation":" pr-4 "}',
    '{"id":"pr-1","body":"Printed twice"}',
  ].join('\n');
  assert.deepEqual(parsePollOutput(output), {
    outcome: 'listed',
    items: [
      { id: 'pr-1', body: 'Review PR 1', conversation: null },
      { id: '2', body: '{"number":2}', conversation: null },
      { id: 'pr-3', body: '{"id":"pr-3","title":"Fix"}', conversation: null },
      { id: 'pr-4', body: 'Again', conversation: 'pr-4' },
    ],
  });
  assert.deepEqual(parsePollOutput(''), { outcome: 'listed', items: [] });
});

test('a line that is not an object with an id makes the whole output invalid', () => {
  for (const line of ['not json', '["pr-1"]', '{"body":"No id"}', '{"id":" "}']) {
    assert.deepEqual(parsePollOutput(`{"id":"pr-1"}\n${line}`), {
      outcome: 'invalid',
      error: `webhookPoll must print one JSON object with an id per line, got: ${line}`,
    });
  }
});

test('the ids that are still listed stay known, and the others up to a limit', () => {
  assert.deepEqual(mergeSeenIds(['a', 'b', 'c'], ['c', 'd', 'e'], new Set(['d'])), [
    'a',
    'b',
    'c',
    'd',
  ]);
  const gone = Array.from({ length: UNLISTED_SEEN_LIMIT + 5 }, (_, index) => `gone-${index}`);
  const merged = mergeSeenIds([...gone, 'kept'], ['kept'], new Set());
  assert.equal(merged.length, UNLISTED_SEEN_LIMIT + 1);
  assert.equal(merged[0], 'gone-5');
  assert.equal(merged.at(-1), 'kept');
});

test('the first poll only notes the items, and a later one starts a run for each new item', async () => {
  const reviews = addRoutine('reviews');
  listItems({ id: 'pr-1', body: 'Review PR 1' });
  assert.equal(await poll(reviews), 'polled reviews: noted 1 item, new ones start runs');
  assert.deepEqual(listWebhookCalls(reviews), []);

  assert.equal(await poll(reviews), null);
  assert.deepEqual(listWebhookCalls(reviews), []);

  listItems({ id: 'pr-1', body: 'Review PR 1' }, { id: 'pr-2', body: 'Review PR 2' });
  assert.equal(await poll(reviews), 'polled reviews: 1 item new');
  const [call] = listWebhookCalls(reviews);
  assert.equal(call?.outcome, 'started');
  assert.equal(call.source, 'poll');
  assert.equal(call.preview, 'Review PR 2');

  assert.equal(await poll(reviews), null);
  assert.equal(listWebhookCalls(reviews).length, 1);
});

test('new items wait in the queue while the routine runs, with their conversation', async () => {
  const mentions = addRoutine('mentions');
  listItems();
  await poll(mentions);
  keepRunning(mentions);

  listItems({ id: 'c-1', body: 'First' }, { id: 'c-2', body: 'Second', conversation: 'pr-7' });
  assert.equal(await poll(mentions), 'polled mentions: 2 items new');
  assert.equal(countQueuedWebhooks(mentions), 2);
  assert.deepEqual(
    listWebhookCalls(mentions).map(call => call.outcome),
    ['queued', 'queued'],
  );
  const queueDir = path.join(stateDir, 'queue', mentions);
  const [conversation] = fs.readdirSync(queueDir).filter(entry => entry.endsWith('.conversation'));
  assert.ok(conversation);
  assert.equal(fs.readFileSync(path.join(queueDir, conversation), 'utf8'), 'pr-7');
});

test('an item that finds the queue full stays new for the next poll', async () => {
  const flood = addRoutine('flood');
  listItems();
  await poll(flood);
  for (let index = 0; index < WEBHOOK_QUEUE_LIMIT; index += 1) {
    enqueueWebhook(flood, makeWebhook(`queued-${index}`, ''));
  }

  listItems({ id: 'late', body: 'Late' });
  assert.equal(await poll(flood), 'polled flood: 1 item new, 1 for a later poll');
  assert.deepEqual(listWebhookCalls(flood), []);
  assert.deepEqual(readPollState(flood)?.seen, []);
});

test('a poll that fails starts one failed run for several failures in a row', async () => {
  const broken = addRoutine('broken', 'echo no token >&2; exit 3');
  assert.equal(
    await poll(broken),
    'webhookPoll of broken failed: webhookPoll exited with 3: no token',
  );
  assert.equal(countRunLogs(broken), 1);
  const [log] = fs
    .readdirSync(path.join(stateDir, 'runs', broken))
    .filter(entry => entry.endsWith('.jsonl'));
  assert.ok(log);
  const [event] = fs.readFileSync(path.join(stateDir, 'runs', broken, log), 'utf8').split('\n');
  assert.deepEqual(JSON.parse(event ?? ''), {
    type: 'webhook_poll',
    command: 'echo no token >&2; exit 3',
    exitCode: 3,
    output: 'no token',
  });

  await poll(broken);
  assert.equal(countRunLogs(broken), 1);
  assert.equal(readPollState(broken)?.seen, null);
  assert.equal(readPollState(broken)?.isFailureReported, true);
});

test('a failure while the routine runs is reported by a later poll, and a good poll ends it', async () => {
  const flaky = addRoutine('flaky', `cat ${path.join(tmp, 'flaky.jsonl')}`);
  keepRunning(flaky);
  assert.match(
    (await poll(flaky)) ?? '',
    /^webhookPoll of flaky failed: webhookPoll exited with 1/,
  );
  assert.equal(countRunLogs(flaky), 0);
  assert.equal(readPollState(flaky)?.isFailureReported, false);

  fs.writeFileSync(path.join(tmp, 'flaky.jsonl'), 'not an item');
  assert.equal(
    await poll(flaky),
    'webhookPoll of flaky failed: webhookPoll must print one JSON object with an id per line, got: not an item',
  );
  assert.equal(countRunLogs(flaky), 0);

  fs.writeFileSync(path.join(tmp, 'flaky.jsonl'), '{"id":"a"}');
  assert.equal(await poll(flaky), 'polled flaky: noted 1 item, new ones start runs');
  assert.deepEqual(readPollState(flaky)?.seen, ['a']);
});

test('a routine is polled again once its minutes have passed', async () => {
  const paced = addRoutine('paced', 'true\nwebhookPollMinutes: 10');
  const routine = getRoutine(paced);
  const polledAt = new Date('2026-12-07T10:00:00Z');
  assert.equal(checkIsPollDue(routine, polledAt), true);
  await poll(paced, polledAt);
  assert.equal(checkIsPollDue(routine, new Date('2026-12-07T10:09:00Z')), false);
  assert.equal(checkIsPollDue(routine, new Date('2026-12-07T10:10:00Z')), true);
  const unpolled = { ...routine, webhookPoll: null, webhookPollMinutes: null };
  assert.equal(checkIsPollDue(unpolled, new Date('2026-12-07T11:00:00Z')), false);
});

test('a poll that runs past its limit is killed and fails a run, and the ids stay as they were', async () => {
  const slow = addRoutine('slow');
  listItems({ id: 'pr-1' });
  await poll(slow);

  const line = await pollWebhooks(getRoutine(slow), 'sleep 5', new Date(), 100);
  assert.match(line ?? '', /^webhookPoll of slow failed: webhookPoll was killed after /);
  assert.equal(countRunLogs(slow), 1);
  assert.deepEqual(readPollState(slow)?.seen, ['pr-1']);
});

test('a routine is not polled again while its poll still runs', async () => {
  const lasting = addRoutine('lasting', 'sleep 0.3');
  const routine = getRoutine(lasting);
  const startedAt = new Date('2026-12-07T10:00:00Z');
  const running = poll(lasting, startedAt);
  assert.equal(checkIsPollDue(routine, new Date('2026-12-07T10:05:00Z')), false);
  await running;
  assert.equal(checkIsPollDue(routine, new Date('2026-12-07T10:05:00Z')), true);
});

test('the gate of a routine that also takes requests does not run for polled items', async () => {
  const gated = addRoutine('gated', `cat ${itemsFile}\nwebhook: true\nwebhookGate: exit 1`);
  listItems();
  await poll(gated);
  const request = { body: Buffer.from('{}'), headers: {} };
  assert.equal((await receiveWebhook(getRoutine(gated), request)).outcome, 'rejected');

  listItems({ id: 'pr-9', body: 'Review PR 9' });
  assert.equal(await poll(gated), 'polled gated: 1 item new');
  assert.deepEqual(
    listWebhookCalls(gated).map(call => [call.source, call.outcome]),
    [['poll', 'started']],
  );
});
