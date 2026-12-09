import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import { countChangedLines, decideSaveMemory } from './memory';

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

test('changed lines count what was added and removed, without blank lines, and a moved line as kept', () => {
  const before = [
    'Watch the deploys.',
    '',
    'Skip the staging ones.',
    'Skip the staging ones.',
  ].join('\n');
  const after = ['Skip the staging ones.', 'Watch the deploys.', '', '', 'Name the author.'].join(
    '\n',
  );
  assert.deepEqual(countChangedLines(before, after), { added: 1, removed: 1 });
  assert.deepEqual(countChangedLines('', after), { added: 3, removed: 0 });
  assert.deepEqual(countChangedLines(before, before), { added: 0, removed: 0 });
});
