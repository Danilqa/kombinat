import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toError } from './error';

test('a thrown error stays itself, and anything else becomes an error with its text', () => {
  const error = new Error('Run not found');
  assert.equal(toError(error), error);
  assert.equal(toError('Unknown routine').message, 'Unknown routine');
});
