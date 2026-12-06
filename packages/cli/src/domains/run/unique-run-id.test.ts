import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { routineNameSchema } from 'domains/routine/ids';
import { RUN_ID_WORDS } from 'domains/run/constants';
import { runIdSchema } from 'domains/run/ids';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-test-'));
process.env['KOMBINAT_STATE_DIR'] = path.join(tmp, 'state');

const { createUniqueRunId } = await import('./unique-run-id');
const { getRunsDir } = await import('./storage');
const { writeQueuedRuns } = await import('./queued-runs');

const triage = routineNameSchema.parse('triage');
const digest = routineNameSchema.parse('digest');

test('a new run id is a word, then the local time and date', () => {
  assert.match(
    createUniqueRunId(triage, new Date(2026, 11, 3, 12, 15)),
    /^[a-z]{3,7}-1215-03122026$/,
  );
});

test('ids issued in the same minute stay different, across routines too', () => {
  const now = new Date(2026, 11, 3, 13, 0);
  const ids = Array.from({ length: RUN_ID_WORDS.length + 50 }, (_, index) =>
    createUniqueRunId(index % 2 === 0 ? triage : digest, now),
  );
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => id.endsWith('-1300-03122026')));
  assert.ok(ids.some(id => /^[a-z]{3,7}2-/.test(id)));
});

test('a new run id skips the ids whose files are on disk', () => {
  const free = 'anvil';
  const dir = getRunsDir(triage);
  fs.mkdirSync(dir, { recursive: true });
  const extensions = ['json', 'jsonl', 'payload', 'prompt', 'check-error', 'wait'];
  RUN_ID_WORDS.filter(word => word !== free).forEach((word, index) => {
    const id = `${word}-1400-03122026`;
    if (index % 7 === 6) fs.mkdirSync(path.join(dir, `${id}.messages`));
    else fs.writeFileSync(path.join(dir, `${id}.${extensions[index % 7] ?? 'json'}`), '');
  });

  assert.equal(createUniqueRunId(triage, new Date(2026, 11, 3, 14, 0)), `${free}-1400-03122026`);
  assert.match(createUniqueRunId(digest, new Date(2026, 11, 3, 14, 0)), /^[a-z]{3,7}-1400-/);
});

test('a new run id skips the ids of queued runs and queued webhooks', () => {
  const free = 'hammer';
  const [firstWord = '', ...otherWords] = RUN_ID_WORDS.filter(word => word !== free);
  const queueDir = path.join(tmp, 'state', 'queue', triage);
  fs.mkdirSync(queueDir, { recursive: true });
  otherWords.forEach((word, index) => {
    const entry = `${String(index).padStart(15, '0')}-${word}-1500-03122026`;
    fs.writeFileSync(path.join(queueDir, `${entry}.payload`), '');
  });
  writeQueuedRuns([
    {
      routine: triage,
      id: runIdSchema.parse(`${firstWord}-1500-03122026`),
      trigger: 'manual',
      scheduledFor: null,
      maxParallel: 1,
      queuedAt: new Date().toISOString(),
    },
  ]);

  assert.equal(createUniqueRunId(triage, new Date(2026, 11, 3, 15, 0)), `${free}-1500-03122026`);
});
