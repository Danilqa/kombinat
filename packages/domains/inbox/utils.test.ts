import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import type { InboxState, NotifyLevels } from './types';
import {
  addReadRuns,
  buildRunNotifications,
  changeNotifyLevel,
  decideMarkRunsRead,
  decideNotifyLevel,
  groupInboxRuns,
  keepNotifyLevelsOf,
  listRunsToNotify,
  listUnreadRuns,
} from './utils';

const at = (minute: number) => new Date(Date.UTC(2026, 10, 10, 9, minute)).toISOString();

const run = (id: string, endMinute: number, overrides: Partial<RunRecord> = {}): RunRecord =>
  makeRunRecord({
    id: runIdSchema.parse(id),
    routine: routineNameSchema.parse('triage'),
    startedAt: at(endMinute - 5),
    endedAt: at(endMinute),
    status: 'succeeded',
    resultText: 'Opened #12.',
    ...overrides,
  });

const toIds = (runs: RunRecord[]) => runs.map(({ id }) => id);

const state = (sinceMinute: number, readRuns: RunRecord[] = []): InboxState => ({
  since: at(sinceMinute),
  readRuns: readRuns.map(({ routine, id }) => ({ routine, id })),
});

test('lists the runs that ended since the first look and were not read, last ended first', () => {
  const read = run('read', 40);
  const runs = [
    run('before', 10),
    run('older', 30),
    read,
    run('newer', 50),
    run('running', 45, { status: 'running', endedAt: null }),
  ];

  assert.deepEqual(toIds(listUnreadRuns(runs, state(20, [read]))), ['newer', 'older']);
});

test('a run that is replying to a message waits until the reply ends', () => {
  const replying = run('replying', 30, { replyPid: 4242 });

  assert.deepEqual(listUnreadRuns([replying], state(20)), []);
});

test('marking runs read drops the keys of runs that are gone or older than the first look', () => {
  const kept = run('kept', 30);
  const marked = run('marked', 40);
  const before = run('before', 10);
  const gone = run('gone', 35);

  const next = addReadRuns(state(20, [kept, gone]), [marked, before], [kept, marked, before]);

  assert.deepEqual(next, state(20, [kept, marked]));
});

test('groups failures first, then findings, then runs that report nothing', () => {
  const runs = [
    run('quiet', 50, { resultText: 'No open incidents. The 5xx rate is 0.02%.' }),
    run('found', 40),
    run('timed-out', 30, { status: 'timed_out', resultText: null }),
    run('empty', 20, { resultText: null }),
    run('aborted', 10, { status: 'aborted' }),
  ];

  assert.deepEqual(
    groupInboxRuns(runs).map(({ group, runs: grouped }) => [group, toIds(grouped)]),
    [
      ['needs_look', ['timed-out', 'aborted']],
      ['findings', ['found']],
      ['quiet', ['quiet', 'empty']],
    ],
  );
});

const pushBlocked = {
  tool: 'Bash',
  preview: 'git push -u origin fix/totals',
  rules: ['Bash(git push *)'],
};

test('a succeeded run that was blocked from an action needs a look, even with nothing to report', () => {
  const runs = [
    run('found', 30),
    run('blocked', 20, { resultText: 'No pull request opened.', blockedActions: [pushBlocked] }),
  ];

  assert.deepEqual(
    groupInboxRuns(runs).map(({ group, runs: grouped }) => [group, toIds(grouped)]),
    [
      ['needs_look', ['blocked']],
      ['findings', ['found']],
    ],
  );
});

test('the notification of a blocked run counts what was blocked', () => {
  const [notification] = buildRunNotifications([
    run('blocked', 20, { resultText: 'Fixed #331 on a branch.', blockedActions: [pushBlocked] }),
  ]);

  assert.deepEqual(
    [notification?.title, notification?.body],
    ['triage needs a look', 'Succeeded, 1 blocked: Fixed #331 on a branch.'],
  );
});

test('notifies of the runs that came into the inbox since the last look, as each routine asks', () => {
  const seen = run('seen', 10, { status: 'failed' });
  const failed = run('failed', 20, {
    status: 'failed',
    routine: routineNameSchema.parse('deploy'),
  });
  const found = run('found', 30, { routine: routineNameSchema.parse('deploy') });
  const quiet = run('quiet', 40, {
    resultText: 'Nothing to report.',
    routine: routineNameSchema.parse('deploy'),
  });
  const everyRun = run('every-run', 50, { resultText: 'No new issues.' });
  const unasked = run('unasked', 60, { routine: routineNameSchema.parse('cleanup') });
  const notify: NotifyLevels = {
    [routineNameSchema.parse('deploy')]: 'failures_and_findings',
    [routineNameSchema.parse('triage')]: 'every_run',
    [routineNameSchema.parse('cleanup')]: 'never',
  };

  const runs = listRunsToNotify([seen], {
    runs: [unasked, everyRun, quiet, found, failed, seen],
    notify,
  });

  assert.deepEqual(toIds(runs), ['every-run', 'found', 'failed']);
});

test('a routine that notifies of failures only stays quiet about its findings', () => {
  const notify: NotifyLevels = { [routineNameSchema.parse('triage')]: 'failures' };
  const runs = [run('found', 20), run('timed-out', 30, { status: 'timed_out' })];

  assert.deepEqual(toIds(listRunsToNotify([], { runs, notify })), ['timed-out']);
});

test('a notification names the routine and its group, with the status of a failure', () => {
  const notifications = buildRunNotifications([
    run('failed', 20, { status: 'failed', error: 'claude exited with code 1\nat line 2' }),
    run('found', 30, { resultText: '## Opened #12\n\nDetails follow.' }),
    run('quiet', 40, { resultText: null }),
  ]);

  assert.deepEqual(
    notifications.map(({ title, body, run: notified }) => [title, body, notified?.id]),
    [
      ['triage needs a look', 'Failed: claude exited with code 1', 'failed'],
      ['triage has findings', 'Opened #12', 'found'],
      ['triage has nothing to report', 'Succeeded', 'quiet'],
    ],
  );
});

test('more than 3 runs at once make one notification that counts them by group', () => {
  const runs = [
    run('found', 10),
    run('failed', 20, { status: 'failed' }),
    run('aborted', 30, { status: 'aborted' }),
    run('quiet', 40, { resultText: 'No issues.' }),
  ];

  assert.deepEqual(buildRunNotifications(runs), [
    {
      title: '4 runs finished',
      body: '2 need a look, 1 has findings, 1 has nothing to report.',
      run: null,
    },
  ]);
});

test('changing a routine to never notify drops it, so only the routines that notify are kept', () => {
  const triage = routineNameSchema.parse('triage');
  const deploy = routineNameSchema.parse('deploy');
  const levels = changeNotifyLevel({ [deploy]: 'failures' }, triage, 'every_run');

  assert.deepEqual(changeNotifyLevel(levels, triage, 'failures'), {
    [deploy]: 'failures',
    [triage]: 'failures',
  });
  assert.deepEqual(changeNotifyLevel(levels, deploy, 'never'), { [triage]: 'every_run' });
});

test('a renamed or deleted routine loses its level, so no tab keeps polling for it', () => {
  const triage = routineNameSchema.parse('triage');
  const deleted = routineNameSchema.parse('deleted');
  const levels: NotifyLevels = { [triage]: 'failures', [deleted]: 'every_run' };

  assert.deepEqual(keepNotifyLevelsOf(levels, [triage]), { [triage]: 'failures' });
});

test('marking runs read takes the keys of the runs from the body', () => {
  const key = { routine: routineNameSchema.parse('pr-review'), id: runIdSchema.parse('run-1') };
  assert.deepEqual(decideMarkRunsRead(JSON.stringify({ runs: [key] })), { runs: [key] });
});

test('marking no runs, or runs without their routine, answers 400', () => {
  const error = { status: 400, error: 'The body must list runs with their routine and id' };
  assert.deepEqual(decideMarkRunsRead('{"runs":[]}'), error);
  assert.deepEqual(decideMarkRunsRead('{"runs":[{"id":"run-1"}]}'), error);
});

test('a notify level comes from the body, and any other answers 400', () => {
  assert.deepEqual(decideNotifyLevel('{"level":"failures"}'), { level: 'failures' });
  assert.deepEqual(decideNotifyLevel('{"level":"sometimes"}'), {
    status: 400,
    error: 'level must be one of failures_and_findings, failures, every_run, never',
  });
});
