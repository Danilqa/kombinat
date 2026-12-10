import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { makeApprovalRecord } from 'domains/approval/mocks';
import { routineNameSchema } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';
import { makeRunRecord } from 'domains/run/mocks';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-test-'));
process.env['KOMBINAT_STATE_DIR'] = path.join(tmp, 'state');

const { getRunsDir, writeRunRecord } = await import('../run/storage');
const { writeSettings } = await import('../settings/storage');
const { deleteExpiredRunsOutsideReview } = await import('./retention');
const { writeApprovals } = await import('./storage');

const discovery = routineNameSchema.parse('discovery');
const idea = runIdSchema.parse('idea');
const now = new Date('2026-11-20T09:00:00Z');

function addRun(id: string, startedAt: string): void {
  const logFile = path.join(getRunsDir(discovery), `${id}.jsonl`);
  writeRunRecord(
    makeRunRecord({
      id: runIdSchema.parse(id),
      routine: discovery,
      status: 'succeeded',
      startedAt,
      logFile,
    }),
  );
  fs.writeFileSync(logFile, '{}\n');
}

test('an expired run stays while its result waits for a decision, and goes once it is decided', () => {
  addRun('stale', '2026-11-01T09:00:00Z');
  addRun('idea', '2026-11-02T09:00:00Z');
  addRun('new', '2026-11-19T09:00:00Z');
  writeSettings({ runRetentionDays: 7 });
  const waiting = makeApprovalRecord({ reviewedRun: { routine: discovery, id: idea } });
  writeApprovals([waiting]);

  assert.deepEqual(
    deleteExpiredRunsOutsideReview(now).map(run => run.id),
    ['stale'],
  );

  writeApprovals([{ ...waiting, status: 'declined', decidedAt: now.toISOString() }]);
  assert.deepEqual(
    deleteExpiredRunsOutsideReview(now).map(run => run.id),
    ['idea'],
  );
});
