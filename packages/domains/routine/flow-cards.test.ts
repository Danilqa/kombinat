import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeApproval } from '../approval/mocks';
import type { Approval } from '../approval/types';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import { getFlowCardStateLabel, listFlowCards } from './flow-cards';
import { listFlows } from './flows';
import { routineNameSchema, type RoutineName } from './ids';
import type { Flow, FlowCard, FlowRoutine } from './types';

const name = (value: string): RoutineName => routineNameSchema.parse(value);

const routine = (
  value: string,
  startsAfter: string | null = null,
  approval = false,
): FlowRoutine => ({
  name: name(value),
  startsAfter: startsAfter === null ? null : name(startsAfter),
  approval,
});

function toFlow(routines: FlowRoutine[]): Flow<FlowRoutine> {
  const [flow] = listFlows(routines);
  assert.ok(flow);
  return flow;
}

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

const toSummary = (card: FlowCard) => ({
  start: card.start.id,
  runs: card.runs.map(run => run.id),
  run: card.run.id,
  approval: card.approval?.id ?? null,
  startStage: card.startStage,
  stage: card.stage,
  state: card.state,
});

test('a flow card follows each run that entered the flow on its own down the chain', () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const runs = [
    flowRun('build', 'b1', '01:00', { trigger: 'schedule' }),
    flowRun('review', 'r1', '01:01'),
    flowRun('ship', 's1', '01:02'),
    flowRun('build', 'b2', '02:00', { trigger: 'schedule' }),
    flowRun('review', 'r2', '02:01', { status: 'failed' }),
    flowRun('build', 'b3', '03:00', { trigger: 'manual', endedAt: null, status: 'running' }),
    flowRun('review', 'manual-review', '01:05', { trigger: 'manual' }),
  ];

  assert.deepEqual(listFlowCards(flow, runs, []).map(toSummary), [
    {
      start: 'b3',
      runs: ['b3'],
      run: 'b3',
      approval: null,
      startStage: 0,
      stage: 0,
      state: 'working',
    },
    {
      start: 'b2',
      runs: ['b2', 'r2'],
      run: 'r2',
      approval: null,
      startStage: 0,
      stage: 1,
      state: 'needs_you',
    },
    {
      start: 'b1',
      runs: ['b1', 'r1', 's1'],
      run: 's1',
      approval: null,
      startStage: 0,
      stage: 2,
      state: 'done',
    },
  ]);
});

test('a chained run belongs to the last run before it that ended before it started', () => {
  const flow = toFlow([routine('build'), routine('review', 'build')]);
  const runs = [
    flowRun('build', 'b1', '01:00', { trigger: 'schedule', endedAt: '2026-12-08T01:00:10Z' }),
    flowRun('build', 'b2', '01:00', { trigger: 'schedule', endedAt: '2026-12-08T01:00:20Z' }),
    flowRun('review', 'r1', '01:01'),
  ];

  assert.deepEqual(
    listFlowCards(flow, runs, []).map(card => card.runs.map(run => run.id)),
    [['b2', 'r1'], ['b1']],
  );
});

test('a blocked action puts a flow card in front of the user even when its run succeeded', () => {
  const flow = toFlow([routine('build'), routine('review', 'build')]);
  const blocked = { tool: 'Bash', preview: 'git push', rules: ['Bash(git push:*)'] };
  const runs = [
    flowRun('build', 'b1', '01:00', { trigger: 'webhook' }),
    flowRun('review', 'r1', '01:01', { blockedActions: [blocked] }),
  ];

  const [card] = listFlowCards(flow, runs, []);

  assert.ok(card);
  assert.equal(card.state, 'needs_you');
  assert.equal(card.run.id, 'r1');
});

test("a later routine's own run stays off the board unless it started the chain or needs the user", () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const runs = [
    flowRun('review', 'quiet', '01:00', { trigger: 'schedule' }),
    flowRun('review', 'failed', '02:00', { trigger: 'schedule', status: 'failed' }),
    flowRun('review', 'passed-on', '03:00', { trigger: 'schedule' }),
    flowRun('ship', 's1', '03:01'),
    flowRun('build', 'quiet-build', '04:00', { trigger: 'schedule' }),
  ];

  assert.deepEqual(
    listFlowCards(flow, runs, []).map(card => [card.start.id, card.startStage, card.stage]),
    [
      ['quiet-build', 0, 0],
      ['passed-on', 1, 2],
      ['failed', 1, 1],
    ],
  );
});

const GATED_FLOW = toFlow([
  routine('build'),
  routine('review', 'build', true),
  routine('ship', 'review'),
]);

const BUILD_RUN = flowRun('build', 'b1', '01:00', { trigger: 'schedule' });

const reviewOf = (run: RunRecord, overrides: Partial<Approval> = {}): Approval =>
  makeApproval({
    nextRoutine: name('review'),
    reviewedRun: { routine: run.routine, id: run.id },
    run,
    ...overrides,
  });

test('a waiting approval puts the card in front of the user at the approval stage, with the run it reviews', () => {
  const approval = reviewOf(BUILD_RUN);

  assert.deepEqual(listFlowCards(GATED_FLOW, [BUILD_RUN], [approval]).map(toSummary), [
    {
      start: 'b1',
      runs: ['b1'],
      run: 'b1',
      approval: approval.id,
      startStage: 0,
      stage: 1,
      state: 'needs_you',
    },
  ]);
});

test('an approval that has not started its run yet keeps the card working at the approval stage', () => {
  const approval = reviewOf(BUILD_RUN, { status: 'approved' });

  assert.deepEqual(listFlowCards(GATED_FLOW, [BUILD_RUN], [approval]).map(toSummary), [
    {
      start: 'b1',
      runs: ['b1'],
      run: 'b1',
      approval: approval.id,
      startStage: 0,
      stage: 1,
      state: 'working',
    },
  ]);
});

test('a declined approval ends the card as declined at the approval stage', () => {
  const approval = reviewOf(BUILD_RUN, { status: 'declined' });

  assert.deepEqual(listFlowCards(GATED_FLOW, [BUILD_RUN], [approval]).map(toSummary), [
    {
      start: 'b1',
      runs: ['b1'],
      run: 'b1',
      approval: approval.id,
      startStage: 0,
      stage: 1,
      state: 'declined',
    },
  ]);
});

test('a failed run that was reviewed and declined no longer needs the user', () => {
  const failed = flowRun('build', 'b1', '01:00', { trigger: 'schedule', status: 'failed' });

  assert.deepEqual(
    listFlowCards(GATED_FLOW, [failed], [reviewOf(failed)]).map(card => card.state),
    ['needs_you'],
  );
  assert.deepEqual(
    listFlowCards(GATED_FLOW, [failed], [reviewOf(failed, { status: 'declined' })]).map(
      card => card.state,
    ),
    ['declined'],
  );
  assert.deepEqual(
    listFlowCards(GATED_FLOW, [failed], []).map(card => card.state),
    ['needs_you'],
  );
});

test('an approved run follows the run it reviewed by the run it started, not by time', () => {
  const laterBuild = flowRun('build', 'b2', '01:30', { trigger: 'schedule' });
  const approved = flowRun('review', 'r1', '02:00');
  const approval = reviewOf(BUILD_RUN, {
    status: 'approved',
    startedRunId: approved.id,
  });
  const runs = [BUILD_RUN, laterBuild, approved, flowRun('ship', 's1', '02:01')];

  assert.deepEqual(listFlowCards(GATED_FLOW, runs, [approval]).map(toSummary), [
    {
      start: 'b2',
      runs: ['b2'],
      run: 'b2',
      approval: null,
      startStage: 0,
      stage: 0,
      state: 'done',
    },
    {
      start: 'b1',
      runs: ['b1', 'r1', 's1'],
      run: 's1',
      approval: null,
      startStage: 0,
      stage: 3,
      state: 'done',
    },
  ]);
});

test('a run of a routine that waits for approval joins no card without an approval that started it', () => {
  const runs = [BUILD_RUN, flowRun('review', 'r1', '01:01')];

  assert.deepEqual(
    listFlowCards(GATED_FLOW, runs, []).map(card => card.runs.map(run => run.id)),
    [['b1']],
  );
});

test('each card state has a label', () => {
  assert.deepEqual(
    (['needs_you', 'working', 'declined', 'done'] as const).map(getFlowCardStateLabel),
    ['Needs you', 'Working', 'Declined', 'Done'],
  );
});
