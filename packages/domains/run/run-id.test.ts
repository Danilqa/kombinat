import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RUN_ID_WORDS } from './constants';
import { createRunId } from './run-id';

test('the words of run ids are short, plain and all different', () => {
  assert.ok(RUN_ID_WORDS.length >= 250);
  assert.equal(new Set(RUN_ID_WORDS).size, RUN_ID_WORDS.length);
  for (const word of RUN_ID_WORDS) assert.match(word, /^[a-z]{3,7}$/);
});

test('a run id is a word, then the local time and date', () => {
  const id = createRunId(new Date(2026, 11, 3, 12, 15, 42));
  const [word, ...stamp] = id.split('-');
  assert.deepEqual(stamp, ['1215', '03122026']);
  assert.ok(RUN_ID_WORDS.includes(word ?? ''));
  assert.match(createRunId(new Date(2026, 0, 5, 7, 4)), /^[a-z]{3,7}-0704-05012026$/);
});

test('a run id takes a word that is not taken yet', () => {
  const now = new Date(2026, 11, 3, 12, 15);
  const free = 'hammer-1215-03122026';
  assert.equal(
    createRunId(now, id => id !== free),
    free,
  );
});

test('once every word of the minute is taken, a run id adds a number to the word', () => {
  const now = new Date(2026, 11, 3, 12, 15);
  const taken = new Set(RUN_ID_WORDS.map(word => `${word}-1215-03122026`));
  const second = createRunId(now, id => taken.has(id));
  assert.match(second, /^[a-z]{3,7}2-1215-03122026$/);
  for (const word of RUN_ID_WORDS) taken.add(`${word}2-1215-03122026`);
  assert.match(
    createRunId(now, id => taken.has(id)),
    /^[a-z]{3,7}3-1215-03122026$/,
  );
});
