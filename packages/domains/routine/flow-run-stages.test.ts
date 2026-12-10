import assert from 'node:assert/strict';
import { test } from 'node:test';
import { match } from 'ts-pattern';

import { makeApproval } from '../approval/mocks';
import { approvalIdSchema } from '../approval/ids';
import type { Approval } from '../approval/types';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import {
  findFlow,
  findFlowOfRoutine,
  findFlowRun,
  findFlowRunOfRun,
  listFlowRunStages,
} from './flow-run-stages';
import { listFlowRuns } from './flow-runs';
import { listFlows } from './flows';
import { routineNameSchema, type RoutineName } from './ids';
import type { Flow, FlowRoutine, FlowRun, FlowRunStage } from './types';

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

const ROUTINES = [
  routine('build'),
  routine('review', 'build', true),
  routine('notes', 'build'),
  routine('ship', 'review'),
  routine('night'),
  routine('tidy', 'night'),
];

const FLOWS = listFlows(ROUTINES);

function toFlow(start: string): Flow<FlowRoutine> {
  const flow = findFlow(FLOWS, name(start));
  assert.ok(flow);
  return flow;
}

const toRun = (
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

const after = (run: RunRecord, before: RunRecord): RunRecord => ({
  ...run,
  startedAfter: { routine: before.routine, id: before.id },
  flowRun: { routine: before.routine, id: before.id },
});

const FIRST_BUILD = toRun('build', 'b1', '01:00', { trigger: 'schedule' });
const SECOND_BUILD = toRun('build', 'b2', '02:00', { trigger: 'schedule' });
const REVIEW = after(toRun('review', 'r1', '01:10'), FIRST_BUILD);
const NOTES = after(toRun('notes', 'n1', '01:01'), FIRST_BUILD);

const reviewOf = (id: string, run: RunRecord, overrides: Partial<Approval> = {}): Approval =>
  makeApproval({
    id: approvalIdSchema.parse(id),
    nextRoutine: name('review'),
    reviewedRun: { routine: run.routine, id: run.id },
    run,
    ...overrides,
  });

const APPROVALS = [
  reviewOf('a1', FIRST_BUILD, { status: 'approved', startedRunId: REVIEW.id }),
  reviewOf('a2', SECOND_BUILD),
];

const FLOW_RUNS = listFlowRuns(
  toFlow('build'),
  [FIRST_BUILD, SECOND_BUILD, REVIEW, NOTES],
  APPROVALS,
);

function toFlowRun(id: string): FlowRun {
  const flowRun = findFlowRun(FLOW_RUNS, { routine: name('build'), id: runIdSchema.parse(id) });
  assert.ok(flowRun);
  return flowRun;
}

const toStageSummary = (stage: FlowRunStage<FlowRoutine>) =>
  match(stage)
    .with({ kind: 'routines' }, ({ routines }) =>
      routines.map(({ routine: { name: routineName }, runs }) => [
        routineName,
        runs.map(run => run.id),
      ]),
    )
    .with({ kind: 'approval' }, ({ routines, approvals }) => [
      'approval',
      routines.map(({ name: routineName }) => routineName),
      approvals.map(({ id }) => id),
    ])
    .exhaustive();

test('a flow is found by its first routine, or by any routine in it', () => {
  assert.equal(findFlow(FLOWS, name('night'))?.start, 'night');
  assert.equal(findFlow(FLOWS, name('tidy')), undefined);
  assert.equal(findFlowOfRoutine(FLOWS, name('ship'))?.start, 'build');
  assert.equal(findFlowOfRoutine(FLOWS, name('tidy'))?.start, 'night');
  assert.equal(findFlowOfRoutine(FLOWS, name('alone')), undefined);
});

test('a flow run is found by its id, or by any run in it', () => {
  assert.equal(toFlowRun('b1').start, FIRST_BUILD);
  assert.equal(findFlowRun(FLOW_RUNS, { routine: name('review'), id: REVIEW.id }), undefined);
  assert.equal(findFlowRunOfRun(FLOW_RUNS, REVIEW)?.id.id, 'b1');
  assert.equal(findFlowRunOfRun(FLOW_RUNS, SECOND_BUILD)?.id.id, 'b2');
  assert.equal(
    findFlowRunOfRun(FLOW_RUNS, { routine: name('ship'), id: runIdSchema.parse('s9') }),
    undefined,
  );
});

test('each stage of a flow run lists the runs of its routines, empty for a routine without one', () => {
  assert.deepEqual(listFlowRunStages(toFlow('build'), toFlowRun('b1')).map(toStageSummary), [
    [['build', ['b1']]],
    ['approval', ['review'], ['a1']],
    [
      ['review', ['r1']],
      ['notes', ['n1']],
    ],
    [['ship', []]],
  ]);
});

test('an approval stage lists only the approvals of its flow run', () => {
  assert.deepEqual(listFlowRunStages(toFlow('build'), toFlowRun('b2')).map(toStageSummary), [
    [['build', ['b2']]],
    ['approval', ['review'], ['a2']],
    [
      ['review', []],
      ['notes', []],
    ],
    [['ship', []]],
  ]);
});
