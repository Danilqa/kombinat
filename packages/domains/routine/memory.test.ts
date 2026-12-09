import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import { decideSaveMemory } from './memory';

const ROUTINE = routineNameSchema.parse('pr-review');

test('notes are saved as they came', () => {
  assert.deepEqual(
    decideSaveMemory('{"text":"Skip the docs"}', { routine: ROUTINE, hasMemory: true }),
    {
      text: 'Skip the docs',
    },
  );
  assert.deepEqual(decideSaveMemory('{"text":""}', { routine: ROUTINE, hasMemory: true }), {
    text: '',
  });
});

test('a routine without memory answers 409 before its body is read', () => {
  assert.deepEqual(decideSaveMemory('{', { routine: ROUTINE, hasMemory: false }), {
    status: 409,
    error: 'pr-review has no memory. It needs agent claude or codex and memory: true',
  });
});

test('notes that are not text or too long answer 400', () => {
  const error = {
    status: 400,
    error: 'The body must be JSON with notes of at most 20000 characters in text',
  };
  assert.deepEqual(decideSaveMemory('{"text":1}', { routine: ROUTINE, hasMemory: true }), error);
  assert.deepEqual(
    decideSaveMemory(JSON.stringify({ text: 'x'.repeat(20_001) }), {
      routine: ROUTINE,
      hasMemory: true,
    }),
    error,
  );
});
