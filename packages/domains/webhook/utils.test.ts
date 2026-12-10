import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  findExpiredWebhookCalls,
  getPollIntervalLabel,
  getQueuePositionLabel,
  getWebhookCallStatusLabel,
} from './utils';

test('a call shows the status of its answer, and a polled item that it was polled', () => {
  assert.equal(getWebhookCallStatusLabel({ source: 'request', status: 401 }), '401');
  assert.equal(getWebhookCallStatusLabel({ source: 'poll', status: 200 }), 'Polled');
});

test('the calls that came longer ago than the retention have expired', () => {
  const now = new Date('2026-10-08T12:00:00Z');
  const calls = [
    { receivedAt: '2026-10-01T11:59:59Z' },
    { receivedAt: '2026-10-01T12:00:00Z' },
    { receivedAt: '2026-10-08T11:00:00Z' },
  ];
  assert.deepEqual(findExpiredWebhookCalls(calls, 7, now), [
    { receivedAt: '2026-10-01T11:59:59Z' },
  ]);
});

test('the first queued webhook is next and the others go by their place in the queue', () => {
  assert.deepEqual([0, 1, 4].map(getQueuePositionLabel), ['Next', '#2', '#5']);
});

test('a poll interval of one minute reads as every minute, and any other in minutes', () => {
  assert.equal(getPollIntervalLabel(1), 'Every minute');
  assert.equal(getPollIntervalLabel(5), 'Every 5 minutes');
});
