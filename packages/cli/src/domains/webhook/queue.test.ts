import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { routineNameSchema } from 'domains/routine/ids';
import { RUN_ID_WORDS } from 'domains/run/constants';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-test-'));
process.env['KOMBINAT_STATE_DIR'] = path.join(tmp, 'state');

const {
  countQueuedWebhooks,
  enqueueWebhook,
  findQueuedConversation,
  listQueuedRoutines,
  listQueuedWebhooks,
  takeQueuedWebhook,
} = await import('./queue');
const { makeWebhook } = await import('./mocks');
const { createUniqueRunId } = await import('../run/unique-run-id');

const triage = routineNameSchema.parse('triage');
const busy = routineNameSchema.parse('busy');
const chat = routineNameSchema.parse('chat');
const burst = routineNameSchema.parse('burst');

test('webhooks leave the queue oldest first, with their run id and payload', () => {
  assert.equal(takeQueuedWebhook(triage), null);
  enqueueWebhook(triage, makeWebhook('hammer-1200-09112026', '{"n":1}'));
  enqueueWebhook(triage, makeWebhook('anvil-1200-09112026', ''));
  assert.deepEqual(listQueuedRoutines(), ['triage']);
  assert.deepEqual(takeQueuedWebhook(triage), makeWebhook('hammer-1200-09112026', '{"n":1}'));
  assert.deepEqual(takeQueuedWebhook(triage), makeWebhook('anvil-1200-09112026', ''));
  assert.equal(countQueuedWebhooks(triage), 0);
  assert.deepEqual(listQueuedRoutines(), []);
});

test('a full queue takes no more webhooks', () => {
  for (let index = 0; index < 100; index++) {
    assert.equal(enqueueWebhook(busy, makeWebhook(`run-${index}`, '')), true);
  }
  assert.equal(enqueueWebhook(busy, makeWebhook('run-100', '', 'session-1')), false);
  assert.equal(countQueuedWebhooks(busy), 100);
  assert.equal(findQueuedConversation(busy, 'session-1'), null);
});

test('a queued webhook keeps its conversation, and the first one queued for it is found', () => {
  enqueueWebhook(chat, makeWebhook('acorn-1200-18112026', 'Plain'));
  enqueueWebhook(chat, makeWebhook('badger-1200-18112026', 'Start', 'session-1'));
  enqueueWebhook(chat, makeWebhook('cabin-1200-18112026', 'Follow up', 'session-1'));
  assert.equal(countQueuedWebhooks(chat), 3);
  assert.deepEqual(
    listQueuedWebhooks(chat).map(webhook => webhook.preview),
    ['Plain', 'Start', 'Follow up'],
  );
  assert.equal(findQueuedConversation(chat, 'session-1'), 'badger-1200-18112026');
  assert.equal(findQueuedConversation(chat, 'session-2'), null);
  assert.deepEqual(takeQueuedWebhook(chat), makeWebhook('acorn-1200-18112026', 'Plain'));
  assert.deepEqual(
    takeQueuedWebhook(chat),
    makeWebhook('badger-1200-18112026', 'Start', 'session-1'),
  );
  assert.equal(findQueuedConversation(chat, 'session-1'), 'cabin-1200-18112026');
  takeQueuedWebhook(chat);
  assert.deepEqual(fs.readdirSync(path.join(tmp, 'state', 'queue', 'chat')), []);
});

test('a queued item keeps whether a poll found it, and counts as a request when the queue does not say', () => {
  const polled = routineNameSchema.parse('polled');
  enqueueWebhook(polled, makeWebhook('delta-1200-08122026', 'New PR', null, 'poll'));
  enqueueWebhook(polled, makeWebhook('ember-1200-08122026', 'Hook'));
  assert.equal(takeQueuedWebhook(polled)?.source, 'poll');
  assert.equal(takeQueuedWebhook(polled)?.source, 'request');
  assert.deepEqual(fs.readdirSync(path.join(tmp, 'state', 'queue', 'polled')), []);
});

test('a new run id is never the id of a queued webhook', () => {
  const now = new Date(2026, 11, 3, 12, 15);
  const queued = RUN_ID_WORDS.slice(0, 100).map(word => `${word}-1215-03122026`);
  for (const id of queued) assert.equal(enqueueWebhook(burst, makeWebhook(id, '')), true);
  const ids = Array.from({ length: RUN_ID_WORDS.length - queued.length }, () =>
    createUniqueRunId(burst, now),
  );
  assert.ok(ids.every(id => !queued.includes(id) && /^[a-z]{3,7}-1215-03122026$/.test(id)));
});
