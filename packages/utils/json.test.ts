import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseJson } from './json';

test('parses JSON, and gives undefined for text that is not JSON', () => {
  assert.deepEqual(parseJson('{"ok":true}'), { ok: true });
  assert.equal(parseJson('null'), null);
  assert.equal(parseJson('{"ok":'), undefined);
  assert.equal(parseJson(''), undefined);
});
