import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import { runIdSchema } from 'domains/run/ids';
import type { RunRecord } from 'domains/run/types';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kombinat-test-'));
const routinesDir = path.join(tmp, 'routines');
const stateDir = path.join(tmp, 'state');
process.env['KOMBINAT_ROUTINES_DIR'] = routinesDir;
process.env['KOMBINAT_STATE_DIR'] = stateDir;
process.env['KOMBINAT_MAX_CONCURRENT'] = '2';
process.env['CLAUDE_BIN'] = path.join(tmp, 'missing-claude');
process.env['CODEX_BIN'] = path.join(tmp, 'missing-codex');
fs.mkdirSync(routinesDir);

const build = routineNameSchema.parse('build');
const review = routineNameSchema.parse('review');
const busy = routineNameSchema.parse('busy');

const { startApprovedRuns, tick } = await import('./tick');
const { readSchedulerState, writeSchedulerState } = await import('./storage');
const { readApprovals, writeApprovals } = await import('../approval/storage');
const { checkIsRunning } = await import('../run/launcher');
const { listRuns, writeRunRecord } = await import('../run/storage');
const { readQueuedRuns } = await import('../run/queued-runs');
const { makeRunRecord } = await import('domains/run/mocks');

function writeRoutine(name: string, frontmatter: string): void {
  fs.writeFileSync(
    path.join(routinesDir, `${name}.md`),
    `---\nname: ${name}\ncwd: /tmp\nagent: command\n${frontmatter}\n---\nShip what build made.`,
  );
}

async function waitUntilIdle(): Promise<void> {
  for (
    let i = 0;
    i < 100 && [build, review, busy].some(name => checkIsRunning({ name, enabled: true }));
    i++
  ) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

function writeBuildRun(id: string, endedAt: string, overrides: Partial<RunRecord> = {}): RunRecord {
  const run = makeRunRecord({
    id: runIdSchema.parse(id),
    routine: build,
    agent: 'command',
    status: 'succeeded',
    endedAt: new Date(endedAt).toISOString(),
    resultText: `Built ${id}.`,
    logFile: path.join(tmp, `${id}.jsonl`),
    ...overrides,
  });
  writeRunRecord(run);
  return run;
}

function writeWorkingRun(routine: RoutineName, id: string): RunRecord {
  const run = makeRunRecord({
    id: runIdSchema.parse(id),
    routine,
    agent: 'command',
    status: 'running',
    pid: process.pid,
    logFile: path.join(tmp, `${id}.jsonl`),
  });
  writeRunRecord(run);
  return run;
}

function approveAll(note: string | null): void {
  writeApprovals(
    readApprovals().map(record => ({
      ...record,
      status: 'approved',
      note,
      decidedAt: '2026-10-04T02:05:00Z',
      result: 'Built b1, then fixed the date parser.',
    })),
  );
}

test('a chained routine that waits for approval records one waiting approval instead of starting', () => {
  writeRoutine('build', 'command: "true"');
  writeRoutine('review', 'startsAfter: build\napproval: true\ncommand: cat');
  writeRoutine('busy', 'command: "true"');
  tick(new Date('2026-10-04T01:00:00'));
  writeBuildRun('b1', '2026-10-04T01:10:00');

  const result = tick(new Date('2026-10-04T01:10:30'));

  assert.deepEqual(result.started, []);
  assert.deepEqual(listRuns(review), []);
  const [approval, ...others] = readApprovals();
  assert.deepEqual(others, []);
  assert.deepEqual(
    [approval?.nextRoutine, approval?.reviewedRun, approval?.status, approval?.startedRunId],
    [review, { routine: build, id: 'b1' }, 'waiting', null],
  );
  assert.equal(approval?.requestedAt, new Date('2026-10-04T01:10:30').toISOString());
  assert.equal(
    readSchedulerState()?.routines[review]?.chainedAfter?.endedAt,
    new Date('2026-10-04T01:10:00').toISOString(),
  );
});

test('the same run of the routine before is not requested twice', () => {
  const state = readSchedulerState();
  assert.ok(state);
  const entry = state.routines[review];
  assert.ok(entry);
  writeSchedulerState({
    ...state,
    routines: {
      ...state.routines,
      [review]: {
        ...entry,
        chainedAfter: { routine: build, endedAt: new Date('2026-10-04T01:00:00').toISOString() },
      },
    },
  });
  const before = readApprovals();

  assert.deepEqual(tick(new Date('2026-10-04T01:11:00')).started, []);
  assert.deepEqual(readApprovals(), before);
  assert.deepEqual(tick(new Date('2026-10-04T01:11:30')).started, []);
  assert.deepEqual(readApprovals(), before);
});

test('an approved approval waits while its routine runs and while no slot is free', () => {
  approveAll('Ship only #491.');
  const working = writeWorkingRun(review, 'r-working');

  const whileRunning = tick(new Date('2026-10-04T02:06:00'));
  assert.deepEqual(whileRunning.started, []);
  assert.deepEqual(whileRunning.skipped, []);
  writeRunRecord({ ...working, status: 'succeeded', pid: null });

  const others = [writeWorkingRun(busy, 'busy-1'), writeWorkingRun(busy, 'busy-2')];
  const whileFull = tick(new Date('2026-10-04T02:06:30'));
  assert.deepEqual(whileFull.started, []);
  assert.deepEqual(whileFull.skipped, ['review (concurrency limit, will retry)']);
  assert.deepEqual(startApprovedRuns(), []);
  assert.deepEqual(
    readApprovals().map(record => record.startedRunId),
    [null],
  );
  for (const other of others) writeRunRecord({ ...other, status: 'succeeded', pid: null });
});

test('an approved approval starts its routine once, with the approved result and the note', async () => {
  assert.deepEqual(tick(new Date('2026-10-04T02:07:00')).started, [review]);
  assert.deepEqual(tick(new Date('2026-10-04T02:07:30')).started, []);
  await waitUntilIdle();

  const [approval] = readApprovals();
  const [started] = listRuns(review).filter(run => run.id !== 'r-working');
  assert.ok(started);
  assert.equal(approval?.startedRunId, started.id);
  assert.equal(started.trigger, 'chain');
  assert.deepEqual(
    [started.startedAfter, started.flowRun],
    [
      { routine: build, id: 'b1' },
      { routine: build, id: 'b1' },
    ],
  );
  assert.equal(
    started.resultText,
    'Ship what build made.\n\nThis run started after a person approved the result of run b1 of build. The result they approved:\n\n```\nBuilt b1, then fixed the date parser.\n```\n\nTheir note for you:\n\n```\nShip only #491.\n```\n',
  );
});

test('an approved approval does not start a disabled routine, and starts it once it is on', async () => {
  writeBuildRun('b2', '2026-10-04T03:00:00');
  tick(new Date('2026-10-04T03:00:30'));
  writeApprovals(
    readApprovals().map(record =>
      record.reviewedRun.id === 'b2'
        ? { ...record, status: 'approved', note: null, result: 'Built b2.' }
        : record,
    ),
  );
  writeRoutine('review', 'startsAfter: build\napproval: true\ncommand: cat\nenabled: false');

  assert.deepEqual(tick(new Date('2026-10-04T03:01:00')).started, []);
  assert.deepEqual(startApprovedRuns(), []);
  const waiting = readApprovals().find(record => record.reviewedRun.id === 'b2');
  assert.ok(waiting);
  assert.equal(waiting.status, 'approved');
  assert.equal(waiting.startedRunId, null);

  writeRoutine('review', 'startsAfter: build\napproval: true\ncommand: cat');
  assert.deepEqual(startApprovedRuns(), [review]);
  await waitUntilIdle();
  assert.notEqual(
    readApprovals().find(record => record.reviewedRun.id === 'b2')?.startedRunId,
    null,
  );
});

test('an approved start belongs to the flow run of the run it reviewed, or to that run when its record is gone', async () => {
  const night = { routine: routineNameSchema.parse('night'), id: runIdSchema.parse('n1') };
  writeBuildRun('b3', '2026-10-04T04:00:00', { flowRun: night });
  tick(new Date('2026-10-04T04:00:30'));
  writeBuildRun('b4', '2026-10-04T04:00:40');
  tick(new Date('2026-10-04T04:00:50'));
  writeApprovals(
    readApprovals().map(record =>
      ['b3', 'b4'].includes(record.reviewedRun.id)
        ? { ...record, status: 'approved', note: null, result: `Built ${record.reviewedRun.id}.` }
        : record,
    ),
  );
  fs.rmSync(path.join(stateDir, 'runs', 'build', 'b4.json'));
  const readStartedLinks = async (reviewed: string) => {
    const id = readApprovals().find(record => record.reviewedRun.id === reviewed)?.startedRunId;
    await waitUntilIdle();
    const run = listRuns(review).find(candidate => candidate.id === id);
    assert.ok(run);
    return [run.startedAfter, run.flowRun];
  };

  assert.deepEqual(startApprovedRuns(), [review]);
  assert.deepEqual(await readStartedLinks('b3'), [{ routine: build, id: 'b3' }, night]);
  assert.deepEqual(startApprovedRuns(), [review]);
  assert.deepEqual(await readStartedLinks('b4'), [
    { routine: build, id: 'b4' },
    { routine: build, id: 'b4' },
  ]);
});

test('approving a batch starts every run it allows at once, without waiting for a tick', async () => {
  writeRoutine(
    'review',
    'startsAfter: build\napproval: true\ncommand: cat\nruns: 2\nmaxParallel: 2',
  );
  await waitUntilIdle();
  writeBuildRun('b5', '2026-10-04T05:00:00');
  tick(new Date('2026-10-04T05:00:30'));
  writeApprovals(
    readApprovals().map(record =>
      record.reviewedRun.id === 'b5'
        ? { ...record, status: 'approved', note: null, result: 'Built b5.' }
        : record,
    ),
  );

  assert.deepEqual(startApprovedRuns(), [review, review]);
  assert.deepEqual(readQueuedRuns(), []);
  await waitUntilIdle();
  assert.equal(listRuns(review).filter(run => run.startedAfter?.id === 'b5').length, 2);
});
