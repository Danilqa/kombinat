import assert from 'node:assert/strict';
import { test } from 'node:test';

import { unwrapFence } from './markdown';

test('takes the body out of a fenced block, and leaves other text as it is', () => {
  assert.equal(unwrapFence('```json\n{"issues": 2}\n```'), '{"issues": 2}');
  assert.equal(unwrapFence('```\n- a note\n```'), '- a note');
  assert.equal(unwrapFence('- a note'), '- a note');
  assert.equal(unwrapFence('text\n```\ncode\n```'), 'text\n```\ncode\n```');
});
