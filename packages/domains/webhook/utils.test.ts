import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getWebhookCallStatusLabel } from './utils';

test('a call shows the status of its answer, and a polled item that it was polled', () => {
  assert.equal(getWebhookCallStatusLabel({ source: 'request', status: 401 }), '401');
  assert.equal(getWebhookCallStatusLabel({ source: 'poll', status: 200 }), 'Polled');
});
