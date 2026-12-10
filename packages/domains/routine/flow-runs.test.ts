import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeApproval } from '../approval/mocks';
import type { Approval } from '../approval/types';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord } from '../run/types';
import { getFlowRunStateLabel, listFlowRuns } from './flow-runs';
import { listFlows } from './flows';
import { routineNameSchema, type RoutineName } from './ids';
import type { Flow, FlowRun, FlowRoutine } from './types';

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

const toSummary = (flowRun: FlowRun) => ({
  start: flowRun.start.id,
  runs: flowRun.runs.map(run => run.id),
  run: flowRun.run.id,
  approval: flowRun.approval?.id ?? null,
  startStage: flowRun.startStage,
  stage: flowRun.stage,
  state: flowRun.state,
});

test('a flow run follows each run that entered the flow on its own down the chain', () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const runs = [
    toRun('build', 'b1', '01:00', { trigger: 'schedule' }),
    toRun('review', 'r1', '01:01'),
    toRun('ship', 's1', '01:02'),
    toRun('build', 'b2', '02:00', { trigger: 'schedule' }),
    toRun('review', 'r2', '02:01', { status: 'failed' }),
    toRun('build', 'b3', '03:00', { trigger: 'manual', endedAt: null, status: 'running' }),
    toRun('review', 'manual-review', '01:05', { trigger: 'manual' }),
  ];

  assert.deepEqual(listFlowRuns(flow, runs, []).map(toSummary), [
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
    toRun('build', 'b1', '01:00', { trigger: 'schedule', endedAt: '2026-12-08T01:00:10Z' }),
    toRun('build', 'b2', '01:00', { trigger: 'schedule', endedAt: '2026-12-08T01:00:20Z' }),
    toRun('review', 'r1', '01:01'),
  ];

  assert.deepEqual(
    listFlowRuns(flow, runs, []).map(flowRun => flowRun.runs.map(run => run.id)),
    [['b2', 'r1'], ['b1']],
  );
});

test('a blocked action puts a flow run in front of the user even when its run succeeded', () => {
  const flow = toFlow([routine('build'), routine('review', 'build')]);
  const blocked = { tool: 'Bash', preview: 'git push', rules: ['Bash(git push:*)'] };
  const runs = [
    toRun('build', 'b1', '01:00', { trigger: 'webhook' }),
    toRun('review', 'r1', '01:01', { blockedActions: [blocked] }),
  ];

  const [flowRun] = listFlowRuns(flow, runs, []);

  assert.ok(flowRun);
  assert.equal(flowRun.state, 'needs_you');
  assert.equal(flowRun.run.id, 'r1');
});

test("a later routine's own run stays off the board unless it started the chain or needs the user", () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const runs = [
    toRun('review', 'quiet', '01:00', { trigger: 'schedule' }),
    toRun('review', 'failed', '02:00', { trigger: 'schedule', status: 'failed' }),
    toRun('review', 'passed-on', '03:00', { trigger: 'schedule' }),
    toRun('ship', 's1', '03:01'),
    toRun('build', 'quiet-build', '04:00', { trigger: 'schedule' }),
  ];

  assert.deepEqual(
    listFlowRuns(flow, runs, []).map(flowRun => [
      flowRun.start.id,
      flowRun.startStage,
      flowRun.stage,
    ]),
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

const BUILD_RUN = toRun('build', 'b1', '01:00', { trigger: 'schedule' });

const reviewOf = (run: RunRecord, overrides: Partial<Approval> = {}): Approval =>
  makeApproval({
    nextRoutine: name('review'),
    reviewedRun: { routine: run.routine, id: run.id },
    run,
    ...overrides,
  });

test('a waiting approval puts the flow run in front of the user at the approval stage, with the run it reviews', () => {
  const approval = reviewOf(BUILD_RUN);

  assert.deepEqual(listFlowRuns(GATED_FLOW, [BUILD_RUN], [approval]).map(toSummary), [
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

test('an approval that has not started its run yet keeps the flow run working at the approval stage', () => {
  const approval = reviewOf(BUILD_RUN, { status: 'approved' });

  assert.deepEqual(listFlowRuns(GATED_FLOW, [BUILD_RUN], [approval]).map(toSummary), [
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

test('a declined approval ends the flow run as declined at the approval stage', () => {
  const approval = reviewOf(BUILD_RUN, { status: 'declined' });

  assert.deepEqual(listFlowRuns(GATED_FLOW, [BUILD_RUN], [approval]).map(toSummary), [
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
  const failed = toRun('build', 'b1', '01:00', { trigger: 'schedule', status: 'failed' });

  assert.deepEqual(
    listFlowRuns(GATED_FLOW, [failed], [reviewOf(failed)]).map(flowRun => flowRun.state),
    ['needs_you'],
  );
  assert.deepEqual(
    listFlowRuns(GATED_FLOW, [failed], [reviewOf(failed, { status: 'declined' })]).map(
      flowRun => flowRun.state,
    ),
    ['declined'],
  );
  assert.deepEqual(
    listFlowRuns(GATED_FLOW, [failed], []).map(flowRun => flowRun.state),
    ['needs_you'],
  );
});

test('an approved run follows the run it reviewed by the run it started, not by time', () => {
  const laterBuild = toRun('build', 'b2', '01:30', { trigger: 'schedule' });
  const approved = toRun('review', 'r1', '02:00');
  const approval = reviewOf(BUILD_RUN, {
    status: 'approved',
    startedRunId: approved.id,
  });
  const runs = [BUILD_RUN, laterBuild, approved, toRun('ship', 's1', '02:01')];

  assert.deepEqual(listFlowRuns(GATED_FLOW, runs, [approval]).map(toSummary), [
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

test('a run of a routine that waits for approval joins no flow run without an approval that started it', () => {
  const runs = [BUILD_RUN, toRun('review', 'r1', '01:01')];

  assert.deepEqual(
    listFlowRuns(GATED_FLOW, runs, []).map(flowRun => flowRun.runs.map(run => run.id)),
    [['b1']],
  );
});

test('each flow run state has a label', () => {
  assert.deepEqual(
    (['needs_you', 'working', 'declined', 'done'] as const).map(getFlowRunStateLabel),
    ['Needs you', 'Working', 'Declined', 'Done'],
  );
});

const linked = (run: RunRecord, before: RunRecord, first: RunRecord = before): RunRecord => ({
  ...run,
  startedAfter: { routine: before.routine, id: before.id },
  flowRun: { routine: first.routine, id: first.id },
});

test('a flow run is named after its first run', () => {
  const flow = toFlow([routine('build'), routine('review', 'build')]);
  const build = toRun('build', 'b1', '01:00', { trigger: 'webhook' });

  assert.deepEqual(
    listFlowRuns(flow, [build], []).map(flowRun => flowRun.id),
    [{ routine: name('build'), id: 'b1' }],
  );
});

test('runs linked by startedAfter join their flow run, every run of a batch included', () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const build = toRun('build', 'b1', '01:00', { trigger: 'schedule' });
  const laterBuild = toRun('build', 'b2', '01:02', { trigger: 'schedule' });
  const firstReview = linked(toRun('review', 'r1', '01:01'), build);
  const secondReview = linked(toRun('review', 'r2', '01:05'), build);
  const ship = linked(toRun('ship', 's1', '01:06'), secondReview, build);
  const runs = [build, laterBuild, firstReview, secondReview, ship];

  assert.deepEqual(
    listFlowRuns(flow, runs, []).map(flowRun => [flowRun.id.id, flowRun.runs.map(run => run.id)]),
    [
      ['b2', ['b2']],
      ['b1', ['b1', 'r1', 'r2', 's1']],
    ],
  );
});

test('a run whose earlier runs were deleted keeps its flow run, under the id of the first run, and never joins another by time', () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const gone = toRun('build', 'gone', '00:30', { trigger: 'schedule' });
  const build = toRun('build', 'b2', '01:00', { trigger: 'schedule' });
  const review = linked(toRun('review', 'r1', '01:01'), gone);
  const ship = linked(toRun('ship', 's1', '01:03'), review, gone);

  assert.deepEqual(
    listFlowRuns(flow, [build, review, ship], []).map(flowRun => [
      flowRun.id.id,
      flowRun.start.id,
      flowRun.runs.map(run => run.id),
    ]),
    [
      ['gone', 'r1', ['r1', 's1']],
      ['b2', 'b2', ['b2']],
    ],
  );
});

test('a run whose run before it was deleted stays in the flow run of its first run', () => {
  const flow = toFlow([routine('build'), routine('review', 'build'), routine('ship', 'review')]);
  const build = toRun('build', 'b1', '01:00', { trigger: 'schedule' });
  const goneReview = linked(toRun('review', 'gone', '01:01'), build);
  const ship = linked(toRun('ship', 's1', '01:03'), goneReview, build);

  assert.deepEqual(
    listFlowRuns(flow, [build, ship], []).map(flowRun => [
      flowRun.id.id,
      flowRun.runs.map(run => run.id),
    ]),
    [['b1', ['b1', 's1']]],
  );
});

test('old runs without startedAfter still link by time next to runs that have it', () => {
  const flow = toFlow([routine('build'), routine('review', 'build')]);
  const oldBuild = toRun('build', 'b0', '01:00', { trigger: 'schedule' });
  const oldReview = toRun('review', 'r0', '01:01');
  const build = toRun('build', 'b1', '01:02', { trigger: 'schedule' });
  const review = linked(toRun('review', 'r1', '01:03'), build);

  assert.deepEqual(
    listFlowRuns(flow, [oldBuild, oldReview, build, review], []).map(flowRun =>
      flowRun.runs.map(run => run.id),
    ),
    [
      ['b1', 'r1'],
      ['b0', 'r0'],
    ],
  );
});

test('a run of a routine that waits for approval joins the run it started after, with or without the approval', () => {
  const review = linked(toRun('review', 'r1', '02:00'), BUILD_RUN);
  const approval = reviewOf(BUILD_RUN, { status: 'approved', startedRunId: review.id });

  for (const approvals of [[approval], []]) {
    assert.deepEqual(
      listFlowRuns(GATED_FLOW, [BUILD_RUN, review], approvals).map(flowRun =>
        flowRun.runs.map(run => run.id),
      ),
      [['b1', 'r1']],
    );
  }
});
