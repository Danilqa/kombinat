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

test('a new run id skips the ids of queued runs', () => {
  const free = 'hammer';
  writeQueuedRuns(
    RUN_ID_WORDS.filter(word => word !== free).map(word => ({
      routine: triage,
      id: runIdSchema.parse(`${word}-1500-03122026`),
      trigger: 'manual' as const,
      scheduledFor: null,
      maxParallel: 1,
      queuedAt: new Date().toISOString(),
    })),
  );

  assert.equal(createUniqueRunId(triage, new Date(2026, 11, 3, 15, 0)), `${free}-1500-03122026`);
});
