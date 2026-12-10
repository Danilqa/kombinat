import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatFlowSteps, getApprovalNote, getFlowTrigger, getRoutineNote } from './flow-labels';
import { listFlows } from './flows';
import { routineNameSchema, type RoutineName } from './ids';
import type { FlowRoutine } from './types';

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

test('a flow starts by its schedule, then a webhook, then a poll, and by hand without them', () => {
  const manual = { schedule: null, webhook: false, poll: null };
  assert.equal(getFlowTrigger({ ...manual, schedule: '0 9 * * *', webhook: true }), 'schedule');
  assert.equal(getFlowTrigger({ ...manual, webhook: true, poll: 'gh pr list' }), 'webhook');
  assert.equal(getFlowTrigger({ ...manual, poll: 'gh pr list' }), 'poll');
  assert.equal(getFlowTrigger(manual), 'manual');
});

test('a step of a flow is described by its routine, its schedule or when it starts', () => {
  const step = {
    description: '',
    scheduleHuman: 'Manual',
    startsAfter: null,
    startsWhen: null,
    approval: false,
  };
  assert.equal(
    getRoutineNote({ ...step, description: 'Reviews the pull requests' }),
    'Reviews the pull requests',
  );
  assert.equal(getRoutineNote(step), 'Manual');
  assert.equal(
    getRoutineNote({ ...step, startsAfter: name('build'), startsWhen: 'fails' }),
    'Starts when build fails',
  );
  assert.equal(
    getRoutineNote({ ...step, startsAfter: name('build'), startsWhen: 'succeeds', approval: true }),
    'Starts when build succeeds, once you approve',
  );
});

test('an approval stage names what the person approves and what starts after it', () => {
  assert.equal(
    getApprovalNote([routine('ship', 'review', true)]),
    'You approve what review found before ship starts',
  );
  assert.equal(
    getApprovalNote([routine('ship', 'review', true), routine('notes', 'triage', true)]),
    'You approve what review or triage found before ship and notes start',
  );
});

test('the steps of a flow read as one line, with the approvals in it', () => {
  const [flow] = listFlows([
    routine('build'),
    routine('review', 'build', true),
    routine('notes', 'build'),
    routine('ship', 'review'),
  ]);
  assert.ok(flow);
  assert.equal(formatFlowSteps(flow), 'build → Your approval → review + notes → ship');
});
