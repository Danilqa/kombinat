import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorBodySchema, okSchema } from './response';

test('an ok body is only { ok: true }', () => {
  assert.deepEqual(okSchema.parse({ ok: true }), { ok: true });
  assert.equal(okSchema.safeParse({ ok: false }).success, false);
  assert.equal(okSchema.safeParse({}).success, false);
});

test('an error body carries the error text', () => {
  assert.deepEqual(errorBodySchema.parse({ error: 'out of order' }), { error: 'out of order' });
  assert.equal(errorBodySchema.safeParse({ error: 404 }).success, false);
});
