import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeApproval } from '../approval/mocks';
import { runIdSchema } from '../run/ids';
import { findFlow, findFlowOfRoutine, listFlowApprovals, listFlows, listFlowStages } from './flows';
import { routineNameSchema, type RoutineName } from './ids';
import type { FlowRoutine, FlowStage } from './types';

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

const names = (routines: FlowRoutine[]) => routines.map(candidate => candidate.name);

const toStageNames = (stages: FlowStage<FlowRoutine>[]) =>
  stages.map(stage => [stage.kind, names(stage.routines)]);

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

test('a step with routines that wait for approval has an approval stage before it', () => {
  const [flow] = listFlows([
    routine('night'),
    routine('review', 'night', true),
    routine('cleanup', 'night'),
    routine('ship', 'review', true),
    routine('notes', 'ship'),
  ]);
  assert.ok(flow);

  assert.deepEqual(toStageNames(listFlowStages(flow)), [
    ['routines', ['night']],
    ['approval', ['review']],
    ['routines', ['review', 'cleanup']],
    ['approval', ['ship']],
    ['routines', ['ship']],
    ['routines', ['notes']],
  ]);
});

test('the first step never has an approval stage, even when its routine waits for one', () => {
  const [flow] = listFlows([routine('orphan', 'gone', true), routine('after-orphan', 'orphan')]);
  assert.ok(flow);

  assert.deepEqual(toStageNames(listFlowStages(flow)), [
    ['routines', ['orphan']],
    ['routines', ['after-orphan']],
  ]);
});

test('the approvals of a flow are those of its routines that wait for approval of the routine before', () => {
  const [flow] = listFlows([
    routine('build'),
    routine('review', 'build', true),
    routine('ship', 'review'),
  ]);
  assert.ok(flow);
  const approval = (id: string, nextRoutine: string, reviewedRoutine: string) =>
    makeApproval({
      nextRoutine: name(nextRoutine),
      reviewedRun: { routine: name(reviewedRoutine), id: runIdSchema.parse(id) },
    });
  const ofReview = approval('b1', 'review', 'build');
  const ofShip = approval('r1', 'ship', 'review');
  const ofOtherFlow = approval('n1', 'notes', 'night');
  const ofAnotherBefore = approval('x1', 'review', 'night');

  assert.deepEqual(listFlowApprovals(flow, [ofShip, ofReview, ofOtherFlow, ofAnotherBefore]), [
    ofReview,
  ]);
});

test('a flow is found by its first routine, or by any routine in it', () => {
  const flows = listFlows([
    routine('build'),
    routine('ship', 'build'),
    routine('night'),
    routine('tidy', 'night'),
  ]);
  assert.equal(findFlow(flows, name('night'))?.start, 'night');
  assert.equal(findFlow(flows, name('tidy')), undefined);
  assert.equal(findFlowOfRoutine(flows, name('ship'))?.start, 'build');
  assert.equal(findFlowOfRoutine(flows, name('tidy'))?.start, 'night');
  assert.equal(findFlowOfRoutine(flows, name('alone')), undefined);
});
