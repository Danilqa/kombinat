import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import {
  checkMeetsChainCondition,
  formatChainRunsSummary,
  getChainConditionLabel,
  listChain,
  listChainLoops,
  listNextRoutines,
} from './chain';
import { routineNameSchema, type RoutineName } from './ids';
import type { ChainCondition, ChainedRoutine } from './types';

const name = (value: string): RoutineName => routineNameSchema.parse(value);

const routine = (value: string, startsAfter: string | null = null): ChainedRoutine => ({
  name: name(value),
  startsAfter: startsAfter === null ? null : name(startsAfter),
});

const names = (routines: ChainedRoutine[]) => routines.map(candidate => candidate.name);

test('a chain lists its routines from the first, each before the ones that start after it', () => {
  const routines = [
    routine('notes', 'review'),
    routine('review', 'night'),
    routine('night'),
    routine('cleanup', 'night'),
    routine('alone'),
  ];

  assert.deepEqual(names(listChain(routines, name('review'))), [
    'night',
    'review',
    'notes',
    'cleanup',
  ]);
  assert.deepEqual(
    names(listChain(routines, name('night'))),
    names(listChain(routines, name('notes'))),
  );
  assert.deepEqual(listChain(routines, name('alone')), []);
});

test('a routine that starts after a missing routine has a chain only with the ones after it', () => {
  const routines = [routine('review', 'gone'), routine('notes', 'review')];

  assert.deepEqual(names(listChain(routines, name('notes'))), ['review', 'notes']);
  assert.deepEqual(listChain([routine('review', 'gone')], name('review')), []);
});

test('loops are found once each, and a chain in a loop still lists each routine once', () => {
  const routines = [
    routine('a', 'b'),
    routine('b', 'a'),
    routine('c', 'a'),
    routine('self', 'self'),
    routine('d', 'e'),
    routine('e'),
  ];

  assert.deepEqual(listChainLoops(routines), [[name('b'), name('a')], [name('self')]]);
  assert.deepEqual(names(listChain(routines, name('c'))), ['b', 'a', 'c']);
});

test('the chain runs summary counts the last runs by status, in the order the chain lists them', () => {
  const chain = [
    { lastRun: { status: 'succeeded' as const, replyPid: null } },
    { lastRun: { status: 'succeeded' as const, replyPid: 4321 } },
    { lastRun: null },
    { lastRun: { status: 'timed_out' as const, replyPid: null } },
    { lastRun: { status: 'succeeded' as const, replyPid: null } },
  ];
  assert.equal(
    formatChainRunsSummary(chain),
    '2 succeeded · 1 running · 1 not run yet · 1 timed out',
  );
});

test('the routine after a run starts only when the run ended as its condition asks', () => {
  const ended = (overrides: Partial<RunRecord>) =>
    makeRunRecord({ status: 'succeeded', resultText: 'Opened 2 pull requests.', ...overrides });
  const findings = ended({});
  const quiet = ended({ resultText: 'Nothing to review.' });
  const blocked = ended({ blockedActions: [{ tool: 'Bash', preview: 'git push', rules: [] }] });
  const failed = ended({ status: 'failed', resultText: null });
  const timedOut = ended({ status: 'timed_out' });
  const waiting = ended({ status: 'waiting' });
  const meeting = (condition: ChainCondition) =>
    [findings, quiet, blocked, failed, timedOut, waiting].map(candidate =>
      checkMeetsChainCondition(candidate, condition),
    );

  assert.deepEqual(meeting('finishes'), [true, true, true, true, true, false]);
  assert.deepEqual(meeting('succeeds'), [true, true, true, false, false, false]);
  assert.deepEqual(meeting('fails'), [false, false, false, true, true, false]);
  assert.deepEqual(meeting('has-findings'), [true, false, false, false, false, false]);
});

test('the next routines of a routine are the ones of its chain that start after it', () => {
  const chain = [
    routine('night'),
    routine('review', 'night'),
    routine('cleanup', 'night'),
    routine('notes', 'review'),
  ];
  assert.deepEqual(names(listNextRoutines(chain, name('night'))), ['review', 'cleanup']);
  assert.deepEqual(names(listNextRoutines(chain, name('notes'))), []);
});

test('the condition of a chained start names its routine, and the approval that it waits for', () => {
  assert.equal(getChainConditionLabel('fails'), 'when it fails');
  assert.equal(
    getChainConditionLabel('has-findings', { subject: 'night-tasks' }),
    'when night-tasks has findings',
  );
  assert.equal(
    getChainConditionLabel('succeeds', { hasApproval: true }),
    'when it succeeds, once you approve',
  );
});
