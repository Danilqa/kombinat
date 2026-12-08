import assert from 'node:assert/strict';
import { test } from 'node:test';

import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import { routineNameSchema, type RoutineName } from './ids';
import type { ChainedRoutine } from './types';
import {
  formatChainRunsSummary,
  listChain,
  listChainLoops,
  listFlowCards,
  listFlows,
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

test('flows start at each first routine and group the routines after it by step', () => {
  const routines = [
    routine('notes', 'review'),
    routine('review', 'night'),
    routine('night'),
    routine('cleanup', 'night'),
    routine('alone'),
    routine('a', 'b'),
    routine('b', 'a'),
    routine('after-loop', 'a'),
    routine('orphan', 'gone'),
    routine('after-orphan', 'orphan'),
  ];

  assert.deepEqual(
    listFlows(routines).map(flow => ({ start: flow.start, steps: flow.steps.map(names) })),
    [
      { start: name('night'), steps: [['night'], ['review', 'cleanup'], ['notes']] },
      { start: name('orphan'), steps: [['orphan'], ['after-orphan']] },
    ],
  );
});

const flowRun = (
  routineName: string,
  id: string,
  startedAt: string,
  overrides: Partial<RunRecord> = {},
): RunRecord =>
  makeRunRecord({
    routine: name(routineName),
    id: runIdSchema.parse(id),
    trigger: 'chain',
    startedAt: `2026-12-08T${startedAt}:00Z`,
    endedAt: `2026-12-08T${startedAt}:30Z`,
    status: 'succeeded',
    ...overrides,
  });

test('a flow card follows each run that entered the flow on its own down the chain', () => {
  const [flow] = listFlows([
    routine('build'),
    routine('review', 'build'),
    routine('ship', 'review'),
  ]);
  assert.ok(flow);
  const runs = [
    flowRun('build', 'b1', '01:00', { trigger: 'schedule' }),
    flowRun('review', 'r1', '01:01'),
    flowRun('ship', 's1', '01:02'),
    flowRun('build', 'b2', '02:00', { trigger: 'schedule' }),
    flowRun('review', 'r2', '02:01', { status: 'failed' }),
    flowRun('build', 'b3', '03:00', { trigger: 'manual', endedAt: null, status: 'running' }),
    flowRun('review', 'manual-review', '01:05', { trigger: 'manual' }),
  ];

  const cards = listFlowCards(flow, runs).map(card => ({
    start: card.start.id,
    runs: card.runs.map(run => run.id),
    run: card.run.id,
    startStep: card.startStep,
    step: card.step,
    state: card.state,
  }));

  assert.deepEqual(cards, [
    { start: 'b3', runs: ['b3'], run: 'b3', startStep: 0, step: 0, state: 'working' },
    { start: 'b2', runs: ['b2', 'r2'], run: 'r2', startStep: 0, step: 1, state: 'needs_you' },
    { start: 'b1', runs: ['b1', 'r1', 's1'], run: 's1', startStep: 0, step: 2, state: 'done' },
  ]);
});

test('a chained run belongs to the last run before it that ended before it started', () => {
  const [flow] = listFlows([routine('build'), routine('review', 'build')]);
  assert.ok(flow);
  const runs = [
    flowRun('build', 'b1', '01:00', { trigger: 'schedule', endedAt: '2026-12-08T01:00:10Z' }),
    flowRun('build', 'b2', '01:00', { trigger: 'schedule', endedAt: '2026-12-08T01:00:20Z' }),
    flowRun('review', 'r1', '01:01'),
  ];

  const cards = listFlowCards(flow, runs);

  assert.deepEqual(
    cards.map(card => card.runs.map(run => run.id)),
    [['b2', 'r1'], ['b1']],
  );
});

test('a blocked action puts a flow card in front of the user even when its run succeeded', () => {
  const [flow] = listFlows([routine('build'), routine('review', 'build')]);
  assert.ok(flow);
  const blocked = { tool: 'Bash', preview: 'git push', rules: ['Bash(git push:*)'] };
  const runs = [
    flowRun('build', 'b1', '01:00', { trigger: 'webhook' }),
    flowRun('review', 'r1', '01:01', { blockedActions: [blocked] }),
  ];

  const [card] = listFlowCards(flow, runs);

  assert.ok(card);
  assert.equal(card.state, 'needs_you');
  assert.equal(card.run.id, 'r1');
});

test("a later routine's own run stays off the board unless it started the chain or needs the user", () => {
  const [flow] = listFlows([
    routine('build'),
    routine('review', 'build'),
    routine('ship', 'review'),
  ]);
  assert.ok(flow);
  const runs = [
    flowRun('review', 'quiet', '01:00', { trigger: 'schedule' }),
    flowRun('review', 'failed', '02:00', { trigger: 'schedule', status: 'failed' }),
    flowRun('review', 'passed-on', '03:00', { trigger: 'schedule' }),
    flowRun('ship', 's1', '03:01'),
    flowRun('build', 'quiet-build', '04:00', { trigger: 'schedule' }),
  ];

  assert.deepEqual(
    listFlowCards(flow, runs).map(card => [card.start.id, card.startStep, card.step]),
    [
      ['quiet-build', 0, 0],
      ['passed-on', 1, 2],
      ['failed', 1, 1],
    ],
  );
});
