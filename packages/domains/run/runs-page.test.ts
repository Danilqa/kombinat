import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from './ids';
import { makeRunRecord } from './mocks';
import {
  decodeRunsCursor,
  encodeRunsCursor,
  filterRuns,
  getRunSearchExcerpt,
  paginateRuns,
  parseRunsPageQuery,
} from './runs-page';
import { RUNS_CURSOR_ERROR, RUNS_FLOW_RUN_ERROR, RUNS_STATUS_ERROR } from './constants';
import type { RunKey, RunRecord, RunsPage } from './types';

const run = (routine: string, minute: number, id = `run-${minute}`): RunRecord =>
  makeRunRecord({
    id: runIdSchema.parse(id),
    routine: routineNameSchema.parse(routine),
    startedAt: new Date(Date.UTC(2026, 10, 10, 9, minute)).toISOString(),
  });

const toIds = (runs: RunRecord[]) => runs.map(({ routine, id }) => `${routine}/${id}`);

function readNextPage(runs: RunRecord[], page: RunsPage): RunsPage {
  assert.notEqual(page.nextCursor, null);
  return paginateRuns(runs, decodeRunsCursor(page.nextCursor ?? ''), 2);
}

test('pages through runs newest first, with ties in a fixed order', () => {
  const runs = [run('b', 3), run('a', 3, 'run-3x'), run('a', 3), run('a', 2), run('b', 1)];

  const first = paginateRuns(runs, null, 2);
  const second = readNextPage(runs, first);
  const third = readNextPage(runs, second);

  assert.deepEqual(toIds(first.runs), ['b/run-3', 'a/run-3x']);
  assert.deepEqual(toIds(second.runs), ['a/run-3', 'a/run-2']);
  assert.deepEqual(toIds(third.runs), ['b/run-1']);
  assert.equal(third.nextCursor, null);
  assert.equal(first.total, 5);
});

test('new runs do not shift the pages after a cursor', () => {
  const runs = [run('a', 4), run('a', 3), run('a', 2), run('a', 1)];
  const first = paginateRuns(runs, null, 2);

  const second = readNextPage([run('a', 6), run('a', 5), ...runs], first);

  assert.deepEqual(toIds(second.runs), ['a/run-2', 'a/run-1']);
  assert.equal(second.total, 6);
});

test('reads the page query and rejects a cursor it cannot use', () => {
  const cursor = encodeRunsCursor(run('daily-digest', 7));

  assert.deepEqual(parseRunsPageQuery(new URLSearchParams({ routine: 'daily-digest', cursor })), {
    routine: 'daily-digest',
    status: null,
    cursor: { startedAt: '2026-11-10T09:07:00.000Z', routine: 'daily-digest', id: 'run-7' },
    search: null,
    flowRun: null,
  });
  assert.deepEqual(parseRunsPageQuery(new URLSearchParams({ q: '  flaky test ' })), {
    routine: null,
    status: null,
    cursor: null,
    search: 'flaky test',
    flowRun: null,
  });
  assert.deepEqual(parseRunsPageQuery(new URLSearchParams({ q: ' ' })), {
    routine: null,
    status: null,
    cursor: null,
    search: null,
    flowRun: null,
  });
  assert.deepEqual(parseRunsPageQuery(new URLSearchParams({ status: 'failed' })), {
    routine: null,
    status: 'failed',
    cursor: null,
    search: null,
    flowRun: null,
  });
  assert.deepEqual(
    parseRunsPageQuery(new URLSearchParams({ status: 'broken' })),
    RUNS_STATUS_ERROR,
  );
  assert.deepEqual(
    parseRunsPageQuery(new URLSearchParams({ cursor: 'not-a-cursor' })),
    RUNS_CURSOR_ERROR,
  );
  assert.deepEqual(
    parseRunsPageQuery(new URLSearchParams({ cursor: '{"id":"run-7"}' })),
    RUNS_CURSOR_ERROR,
  );
});

test('filters runs by their routine, id, status, trigger, model, result and error', () => {
  const runs = [
    { ...run('daily-digest', 3), resultText: 'Posted the digest to Slack' },
    { ...run('fix-e2e-tests', 2), status: 'failed' as const, error: 'Exit code 1' },
    { ...run('triage-sentry', 1), trigger: 'webhook' as const, model: 'sonnet' },
    { ...run('review-requests', 4), trigger: 'poll' as const },
  ];

  assert.deepEqual(toIds(filterRuns(runs, { status: null, search: 'slack', flowRun: null })), [
    'daily-digest/run-3',
  ]);
  assert.deepEqual(
    toIds(filterRuns(runs, { status: null, search: 'failed exit', flowRun: null })),
    ['fix-e2e-tests/run-2'],
  );
  assert.deepEqual(
    toIds(filterRuns(runs, { status: null, search: 'WEBHOOK sonnet', flowRun: null })),
    ['triage-sentry/run-1'],
  );
  assert.deepEqual(toIds(filterRuns(runs, { status: null, search: 'poll', flowRun: null })), [
    'review-requests/run-4',
  ]);
  assert.deepEqual(toIds(filterRuns(runs, { status: null, search: 'run-2', flowRun: null })), [
    'fix-e2e-tests/run-2',
  ]);
  assert.deepEqual(filterRuns(runs, { status: null, search: 'email', flowRun: null }), []);
  assert.deepEqual(toIds(filterRuns(runs, { status: 'failed', search: null, flowRun: null })), [
    'fix-e2e-tests/run-2',
  ]);
  assert.equal(filterRuns(runs, { status: null, search: null, flowRun: null }), runs);
});

test('a found run shows the words around the search in its result, else in its error', () => {
  const run = { resultText: 'Opened PR #42 for the flaky checkout test', error: 'Exit code 1' };
  assert.equal(getRunSearchExcerpt(run, ''), null);
  assert.equal(getRunSearchExcerpt(run, 'flaky'), 'Opened PR #42 for the flaky checkout test');
  assert.equal(getRunSearchExcerpt(run, 'exit'), 'Exit code 1');
  assert.equal(getRunSearchExcerpt({ resultText: null, error: null }, 'flaky'), null);
});

const key = (routine: string, id: string): RunKey => ({
  routine: routineNameSchema.parse(routine),
  id: runIdSchema.parse(id),
});

test('a flow run is asked for as <routine>/<id>, and anything else answers 400', () => {
  assert.deepEqual(parseRunsPageQuery(new URLSearchParams({ flowRun: 'build/run-1' })), {
    routine: null,
    status: null,
    cursor: null,
    search: null,
    flowRun: key('build', 'run-1'),
  });
  for (const flowRun of ['build', 'build/', '/run-1', 'build/run-1/x']) {
    assert.deepEqual(
      parseRunsPageQuery(new URLSearchParams({ flowRun })),
      RUNS_FLOW_RUN_ERROR,
      flowRun,
    );
  }
});

test('the runs of a flow run are its first run and every run that names it, newest first', () => {
  const first = key('build', 'run-1');
  const runs = [
    { ...run('ship', 9), flowRun: first, startedAfter: key('review', 'run-5') },
    { ...run('build', 8), flowRun: null },
    { ...run('review', 5), flowRun: first, startedAfter: first },
    { ...run('review', 4), flowRun: key('build', 'run-0'), startedAfter: key('build', 'run-0') },
    run('build', 1),
    run('review', 0, 'old-review'),
  ];

  assert.deepEqual(toIds(filterRuns(runs, { status: null, search: null, flowRun: first })), [
    'ship/run-9',
    'review/run-5',
    'build/run-1',
  ]);
  assert.deepEqual(
    toIds(filterRuns(runs, { status: null, search: null, flowRun: key('review', 'old-review') })),
    ['review/old-review'],
  );
  assert.deepEqual(toIds(filterRuns(runs, { status: null, search: 'ship', flowRun: first })), [
    'ship/run-9',
  ]);
});
