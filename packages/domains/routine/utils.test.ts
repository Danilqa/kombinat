import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema, type RoutineName } from './ids';
import type { ChainedRoutine } from './types';
import {
  formatChainRunsSummary,
  getBudgetLabel,
  getGroupLabel,
  listChain,
  listChainLoops,
  listGroupRoutines,
  listGroups,
} from './utils';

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

test('groups are listed once each, by name', () => {
  const groups = [
    { group: 'skill-loop' },
    { group: null },
    { group: 'on-call' },
    { group: 'skill-loop' },
  ];
  assert.deepEqual(listGroups(groups), ['on-call', 'skill-loop']);
  assert.deepEqual(listGroups([{ group: null }]), []);
});

test('a group reads as words, with its first letter in capitals', () => {
  assert.equal(getGroupLabel('release-train'), 'Release train');
  assert.equal(getGroupLabel('on-call'), 'On call');
  assert.equal(getGroupLabel('v2-checks'), 'V2 checks');
});

test('a group lists its own routines, all lists every routine and none the ones without a group', () => {
  const routines = [
    { name: 'skill-audit', group: 'skill-loop' },
    { name: 'say-hello', group: null },
    { name: 'on-call-triage', group: 'on-call' },
  ];
  const names = (group: string) => listGroupRoutines(routines, group).map(({ name }) => name);
  assert.deepEqual(names('skill-loop'), ['skill-audit']);
  assert.deepEqual(names('all'), ['skill-audit', 'say-hello', 'on-call-triage']);
  assert.deepEqual(names('none'), ['say-hello']);
});

test('a budget says its dollars, its tokens or both, and a token limit never reads rounded', () => {
  assert.equal(getBudgetLabel(null, null), null);
  assert.equal(getBudgetLabel(2, null), '$2.00');
  assert.equal(getBudgetLabel(null, 2_000_000), '2M tokens');
  assert.equal(getBudgetLabel(1.5, 750_000), '$1.50 or 750K tokens');
  assert.equal(getBudgetLabel(null, 1_250_000), '1.25M tokens');
  assert.equal(getBudgetLabel(null, 1_234_567), '1,234,567 tokens');
});
