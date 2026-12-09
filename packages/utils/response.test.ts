import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checkIsApiError,
  errorBodySchema,
  NOT_FOUND_ERROR,
  okSchema,
  toApiError,
} from './response';

test('an ok body is only { ok: true }', () => {
  assert.deepEqual(okSchema.parse({ ok: true }), { ok: true });
  assert.equal(okSchema.safeParse({ ok: false }).success, false);
  assert.equal(okSchema.safeParse({}).success, false);
});

test('an error body carries the error text', () => {
  assert.deepEqual(errorBodySchema.parse({ error: 'out of order' }), { error: 'out of order' });
  assert.equal(errorBodySchema.safeParse({ error: 404 }).success, false);
});

test('an error of a request is its status and its text', () => {
  assert.deepEqual(toApiError(409, 'Busy'), { status: 409, error: 'Busy' });
  assert.deepEqual(NOT_FOUND_ERROR, { status: 404, error: 'Not found' });
});

test('a decision is an error or what to do', () => {
  assert.equal(checkIsApiError(toApiError(400, 'Bad')), true);
  assert.equal(checkIsApiError({ runs: 2 }), false);
});
