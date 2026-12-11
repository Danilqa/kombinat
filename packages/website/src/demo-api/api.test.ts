import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMatching } from 'ts-pattern';

import { API_ROUTES, API_STREAM_ROUTES } from 'domains/api/routes';
import { approvalIdSchema, type ApprovalId } from 'domains/approval/ids';
import { getApprovalState } from 'domains/approval/labels';
import { checkIsWaiting } from 'domains/approval/records';
import type { Approval, ApprovalDecisionRequest } from 'domains/approval/types';
import { listFlowRuns } from 'domains/routine/flow-runs';
import { listFlows } from 'domains/routine/flows';
import type { RoutineDetail, RoutineSummary } from 'domains/routine/types';
import { checkCanContinueRun } from 'domains/run/messages';
import { checkHasFindings } from 'domains/run/outcome';
import { checkIsRunActive, checkIsRunWaiting } from 'domains/run/status';
import { formatRunKey, toRunKey } from 'domains/run/run-key';
import type { QueueEntry, RunKey, RunRecord } from 'domains/run/types';
import type { OneTimeRun } from 'domains/scheduler/types';
import { DAY_MS, MINUTE_MS } from 'utils/date-time';
import type { ApiResponse } from 'utils/response';
import { getRoutePath } from 'utils/route';
import type { RouteTarget } from 'utils/route';

import { createDemoApi, type DemoApi } from './api';

type RouteKey = keyof typeof API_ROUTES;

interface ContractRequest {
  path: string;
  search?: string;
  body?: unknown;
}

interface Samples {
  routine: RoutineSummary;
  idleRoutine: RoutineSummary;
  memoryRoutine: RoutineSummary;
  run: RunRecord;
  messageRun: RunRecord;
  blockedRun: RunRecord;
  waitingRun: RunRecord;
  worktreeRun: RunRecord;
  oneTimeRun: OneTimeRun;
  queueEntry: QueueEntry;
  approval: Approval;
}

const NOW = new Date('2026-12-09T14:00:00.000Z');

const NOT_IN_DEMO: RouteKey[] = ['receiveWebhook', 'skipRelease'];

function sendTo(
  api: DemoApi,
  target: RouteTarget,
  { path, search = '', body }: ContractRequest,
  now = NOW,
): ApiResponse {
  const url = new URL(`${path}${search}`, 'https://kombinat.tech');
  const text = body === undefined ? '' : JSON.stringify(body);
  return api.respond(target.method, url, text, now);
}

function send(target: RouteTarget, request: ContractRequest): ApiResponse {
  return sendTo(createDemoApi(NOW), target, request);
}

function listApprovals(api: DemoApi, now = NOW): Approval[] {
  const route = API_ROUTES.getApprovals;
  const answer = sendTo(api, route, { path: getRoutePath(route, {}) }, now);
  return route.response.parse(answer.body).approvals;
}

function findApproval(api: DemoApi, id: ApprovalId, now = NOW): Approval {
  const approval = listApprovals(api, now).find(candidate => candidate.id === id);
  assert.ok(approval !== undefined);
  return approval;
}

function findWaitingApproval(api: DemoApi): Approval {
  const approval = listApprovals(api).find(checkIsWaiting);
  assert.ok(approval !== undefined);
  return approval;
}

function sendDecision(
  api: DemoApi,
  approval: Approval,
  body: ApprovalDecisionRequest,
  now = NOW,
): ApiResponse {
  const route = API_ROUTES.decideApproval;
  return sendTo(api, route, { path: getRoutePath(route, { id: approval.id }), body }, now);
}

function getRun(api: DemoApi, run: RunKey, now = NOW): RunRecord {
  const route = API_ROUTES.getRun;
  const answer = sendTo(api, route, { path: getRoutePath(route, toRunKey(run)) }, now);
  return route.response.parse(answer.body);
}

function listAllRuns(): RunRecord[] {
  const route = API_ROUTES.getRunsPage;
  const runs: RunRecord[] = [];
  let search = '';
  for (;;) {
    const page = route.response.parse(send(route, { path: getRoutePath(route, {}), search }).body);
    runs.push(...page.runs);
    if (page.nextCursor === null) return runs;
    search = `?cursor=${encodeURIComponent(page.nextCursor)}`;
  }
}

function listFirstRunKeys(api: DemoApi): string[] {
  const route = API_ROUTES.getRunsPage;
  const answer = sendTo(api, route, { path: getRoutePath(route, {}) });
  return route.response.parse(answer.body).runs.map(run => `${run.routine}/${run.id}`);
}

function getRoutineDetail(routine: RoutineSummary): RoutineDetail {
  const route = API_ROUTES.getRoutine;
  return route.response.parse(
    send(route, { path: getRoutePath(route, { name: routine.name }) }).body,
  );
}

function findSamples(): Samples {
  const routinesRoute = API_ROUTES.getRoutines;
  const routines = routinesRoute.response.parse(
    send(routinesRoute, { path: getRoutePath(routinesRoute, {}) }).body,
  );
  const runs = listAllRuns();
  const idleRoutines = new Set(
    routines.filter(candidate => !candidate.running).map(candidate => candidate.name),
  );
  const [routine] = routines;
  const idleRoutine = routines.find(candidate => idleRoutines.has(candidate.name));
  const memoryRoutine = routines.find(candidate => candidate.memory);
  const [run] = runs;
  const messageRun = runs.find(
    candidate => idleRoutines.has(candidate.routine) && checkCanContinueRun(candidate),
  );
  const blockedRun = runs.find(
    candidate =>
      idleRoutines.has(candidate.routine) &&
      candidate.blockedActions.length > 0 &&
      checkCanContinueRun(candidate),
  );
  const waitingRun = runs.find(checkIsRunWaiting);
  const worktreeRun = runs.find(
    candidate =>
      isMatching({ worktree: { state: 'present' } }, candidate) && !checkIsRunActive(candidate),
  );
  const [oneTimeRun] = routines.flatMap(candidate => getRoutineDetail(candidate).oneTimeRuns);
  const [queueEntry] = routines.flatMap(candidate => getRoutineDetail(candidate).queue);
  const approval = findWaitingApproval(createDemoApi(NOW));
  assert.ok(routine !== undefined && idleRoutine !== undefined && memoryRoutine !== undefined);
  assert.ok(run !== undefined && messageRun !== undefined && blockedRun !== undefined);
  assert.ok(waitingRun !== undefined && worktreeRun !== undefined && oneTimeRun !== undefined);
  assert.ok(queueEntry !== undefined);
  return {
    routine,
    idleRoutine,
    memoryRoutine,
    run,
    messageRun,
    blockedRun,
    waitingRun,
    worktreeRun,
    oneTimeRun,
    queueEntry,
    approval,
  };
}

const NEW_ROUTINE = {
  template: 'review-pull-requests',
  name: 'contract-check',
  cwd: '/Users/demo/app',
  schedule: 'manual',
  agent: 'claude',
  model: null,
  prompt: 'Review the open pull requests.',
};

const REQUESTS: Record<RouteKey, (samples: Samples) => ContractRequest> = {
  getAgents: () => ({ path: getRoutePath(API_ROUTES.getAgents, {}) }),
  getDaemonStatus: () => ({ path: getRoutePath(API_ROUTES.getDaemonStatus, {}) }),
  getSettings: () => ({ path: getRoutePath(API_ROUTES.getSettings, {}) }),
  updateSettings: () => ({
    path: getRoutePath(API_ROUTES.updateSettings, {}),
    body: { runRetentionDays: 30 },
  }),
  getReleaseUpdate: () => ({ path: getRoutePath(API_ROUTES.getReleaseUpdate, {}) }),
  skipRelease: () => ({ path: getRoutePath(API_ROUTES.skipRelease, { version: '0.9.0' }) }),
  getRunsPage: () => ({ path: getRoutePath(API_ROUTES.getRunsPage, {}) }),
  getRun: ({ run }) => ({ path: getRoutePath(API_ROUTES.getRun, toRunKey(run)) }),
  getRunTranscript: ({ run }) => ({
    path: getRoutePath(API_ROUTES.getRunTranscript, toRunKey(run)),
  }),
  sendRunMessage: ({ messageRun }) => ({
    path: getRoutePath(API_ROUTES.sendRunMessage, toRunKey(messageRun)),
    body: { text: 'Look at the flaky test too.' },
  }),
  allowBlockedActions: ({ blockedRun }) => ({
    path: getRoutePath(API_ROUTES.allowBlockedActions, toRunKey(blockedRun)),
  }),
  sendWaitAction: ({ waitingRun }) => ({
    path: getRoutePath(API_ROUTES.sendWaitAction, {
      ...toRunKey(waitingRun),
      action: 'continue',
    }),
  }),
  removeRunWorktree: ({ worktreeRun }) => ({
    path: getRoutePath(API_ROUTES.removeRunWorktree, toRunKey(worktreeRun)),
  }),
  getRoutines: () => ({ path: getRoutePath(API_ROUTES.getRoutines, {}) }),
  addRoutine: () => ({ path: getRoutePath(API_ROUTES.addRoutine, {}), body: NEW_ROUTINE }),
  getRoutine: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.getRoutine, { name: routine.name }),
  }),
  startRoutineRun: ({ idleRoutine }) => ({
    path: getRoutePath(API_ROUTES.startRoutineRun, { name: idleRoutine.name }),
  }),
  cancelQueuedRuns: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.cancelQueuedRuns, { name: routine.name }),
  }),
  cancelQueuedRun: ({ queueEntry }) => ({
    path: getRoutePath(API_ROUTES.cancelQueuedRun, {
      name: queueEntry.routine,
      id: queueEntry.id,
    }),
  }),
  scheduleOneTimeRun: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.scheduleOneTimeRun, { name: routine.name }),
    body: { at: new Date(NOW.getTime() + DAY_MS).toISOString() },
  }),
  cancelOneTimeRun: ({ oneTimeRun }) => ({
    path: getRoutePath(API_ROUTES.cancelOneTimeRun, { name: oneTimeRun.routine }),
    body: { at: oneTimeRun.at },
  }),
  saveRoutineMemory: ({ memoryRoutine }) => ({
    path: getRoutePath(API_ROUTES.saveRoutineMemory, { name: memoryRoutine.name }),
    body: { text: 'Skip the docs folder.' },
  }),
  receiveWebhook: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.receiveWebhook, { name: routine.name }),
    body: { action: 'opened' },
  }),
  getCalendar: () => ({
    path: getRoutePath(API_ROUTES.getCalendar, {}),
    search: `?from=${new Date(NOW.getTime() - DAY_MS).toISOString()}&to=${new Date(NOW.getTime() + 6 * DAY_MS).toISOString()}`,
  }),
  getPlanForecasts: () => ({ path: getRoutePath(API_ROUTES.getPlanForecasts, {}) }),
  getInbox: () => ({ path: getRoutePath(API_ROUTES.getInbox, {}) }),
  markRunsRead: ({ run }) => ({
    path: getRoutePath(API_ROUTES.markRunsRead, {}),
    body: { runs: [toRunKey(run)] },
  }),
  setNotifyLevel: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.setNotifyLevel, { name: routine.name }),
    body: { level: 'every_run' },
  }),
  getInsights: () => ({ path: getRoutePath(API_ROUTES.getInsights, {}), search: '?days=7' }),
  getApprovals: () => ({ path: getRoutePath(API_ROUTES.getApprovals, {}) }),
  decideApproval: ({ approval }) => ({
    path: getRoutePath(API_ROUTES.decideApproval, { id: approval.id }),
    body: { decision: 'decline' },
  }),
};

const SAMPLES = findSamples();

function checkIsRouteKey(key: string): key is RouteKey {
  return key in API_ROUTES;
}

test('the demo answers every route it supports with success and the schema of the route', () => {
  const keys = Object.keys(API_ROUTES).filter(checkIsRouteKey);
  for (const key of keys.filter(candidate => !NOT_IN_DEMO.includes(candidate))) {
    const route = API_ROUTES[key];
    const { status, body } = send(route, REQUESTS[key](SAMPLES));
    const answer = `${route.method} ${route.path} answered ${status} ${JSON.stringify(body)}`;
    assert.ok(status >= 200 && status < 300, answer);
    assert.ok(route.response.safeParse(body).success, answer);
  }
});

test('the demo answers as the daemon does a new routine that is wrong in two ways, and an unknown routine of a run', () => {
  const addRoutine = API_ROUTES.addRoutine;
  const body = { ...NEW_ROUTINE, schedule: 'every day', agent: 'command' };
  assert.deepEqual(send(addRoutine, { path: getRoutePath(addRoutine, {}), body }), {
    status: 400,
    body: { error: 'every day is not a cron schedule or manual' },
  });
  const waitAction = API_ROUTES.sendWaitAction;
  const path = getRoutePath(waitAction, {
    routine: 'no-such-routine',
    id: SAMPLES.waitingRun.id,
    action: 'continue',
  });
  assert.deepEqual(send(waitAction, { path }), {
    status: 404,
    body: { error: 'Run not found' },
  });
});

test('the demo answers Not found for the routes it leaves out', () => {
  for (const key of NOT_IN_DEMO) {
    assert.deepEqual(send(API_ROUTES[key], REQUESTS[key](SAMPLES)), {
      status: 404,
      body: { error: 'Not found' },
    });
  }
});

test('the demo has no stream of changes, so the dashboard stops following it', () => {
  const route = API_STREAM_ROUTES.watchDaemonChanges;
  assert.deepEqual(send(route, { path: getRoutePath(route, {}) }), {
    status: 404,
    body: { error: 'Not found' },
  });
});

test('the demo seeds a waiting, an approved and a declined approval before night-agent-tasks', () => {
  const api = createDemoApi(NOW);
  const approvals = listApprovals(api);
  assert.deepEqual(approvals.map(getApprovalState), ['approved', 'declined', 'waiting']);
  const [approved, declined, waiting] = approvals;
  assert.ok(declined !== undefined && approved !== undefined && waiting !== undefined);
  const latestIdea = listAllRuns().find(
    run => run.routine === 'product-discovery' && checkHasFindings(run),
  );
  assert.ok(latestIdea !== undefined);
  assert.deepEqual(waiting.reviewedRun, toRunKey(latestIdea));
  assert.equal(waiting.nextRoutine, 'night-agent-tasks');
  assert.equal(waiting.result, latestIdea.resultText);
  assert.ok(approved.startedRunId !== null && approved.decidedAt !== null);
  const started = getRun(api, { routine: approved.nextRoutine, id: approved.startedRunId });
  assert.equal(started.trigger, 'chain');
  assert.equal(started.status, 'succeeded');
  assert.ok(started.startedAt >= approved.decidedAt);
  assert.equal(declined.note, 'Too big for what we know. Bring it back if more accounts ask.');
});

test('the pass of the approved idea goes through every routine of its flow', () => {
  const api = createDemoApi(NOW);
  const route = API_ROUTES.getRoutines;
  const routines = route.response.parse(sendTo(api, route, { path: getRoutePath(route, {}) }).body);
  const flow = listFlows(routines).find(candidate => candidate.start === 'product-discovery');
  assert.ok(flow !== undefined);
  assert.deepEqual(
    flow.steps.map(step => step.map(routine => routine.name)),
    [
      ['product-discovery'],
      ['night-agent-tasks'],
      ['pr-review-sweep'],
      ['write-release-notes'],
      ['post-release-monitoring'],
    ],
  );
  const approvals = listApprovals(api);
  const flowRun = listFlowRuns(flow, listAllRuns(), approvals).find(
    candidate => candidate.approval === null && candidate.runs.length === 5,
  );
  assert.ok(flowRun !== undefined);
  assert.equal(flowRun.state, 'done');
  assert.deepEqual(
    flowRun.runs.map(run => run.routine),
    flow.steps.flat().map(routine => routine.name),
  );
  const [start, ...after] = flowRun.runs;
  assert.ok(start !== undefined);
  assert.equal(start.routine, 'product-discovery');
  assert.equal(start.startedAfter, null);
  assert.equal(start.flowRun, null);
  const startKey = toRunKey(start);
  assert.deepEqual(flowRun.id, startKey);
  after.forEach((run, index) => {
    const before = flowRun.runs[index];
    assert.ok(before !== undefined);
    assert.deepEqual(run.flowRun, startKey);
    assert.deepEqual(run.startedAfter, toRunKey(before));
  });

  const runsRoute = API_ROUTES.getRunsPage;
  const flowRunSearch = `?flowRun=${encodeURIComponent(formatRunKey(startKey))}`;
  const flowRunPage = runsRoute.response.parse(
    sendTo(api, runsRoute, { path: getRoutePath(runsRoute, {}), search: flowRunSearch }).body,
  );
  assert.deepEqual(
    flowRunPage.runs.map(run => run.id),
    flowRun.runs.toReversed().map(run => run.id),
  );
  assert.deepEqual(
    sendTo(api, runsRoute, { path: getRoutePath(runsRoute, {}), search: '?flowRun=nope' }),
    { status: 400, body: { error: 'flowRun must be <routine>/<run id>' } },
  );
});

test('approving starts night-agent-tasks at once, and the started run finishes', () => {
  const api = createDemoApi(NOW);
  const waiting = findWaitingApproval(api);
  assert.deepEqual(sendDecision(api, waiting, { decision: 'approve', note: 'Ship it.' }), {
    status: 202,
    body: { ok: true },
  });
  const approved = findApproval(api, waiting.id);
  assert.equal(getApprovalState(approved), 'approved');
  assert.equal(approved.note, 'Ship it.');
  assert.equal(approved.result, waiting.result);
  assert.ok(approved.startedRunId !== null);
  const run = getRun(api, { routine: approved.nextRoutine, id: approved.startedRunId });
  assert.equal(run.trigger, 'chain');
  assert.equal(run.status, 'running');
  assert.equal(run.startedAt, NOW.toISOString());
  assert.deepEqual(run.startedAfter, waiting.reviewedRun);
  assert.deepEqual(run.flowRun, waiting.reviewedRun);
  const done = getRun(api, run, new Date(NOW.getTime() + MINUTE_MS));
  assert.equal(done.status, 'succeeded');
  assert.equal(done.resultText?.startsWith('Built the approved idea'), true);
});

test('asking for changes makes the reviewed run reply, and the approval waits with the revised result', () => {
  const api = createDemoApi(NOW);
  const waiting = findWaitingApproval(api);
  assert.deepEqual(sendDecision(api, waiting, { decision: 'ask_changes', note: '  ' }), {
    status: 400,
    body: { error: 'Say what to change' },
  });
  const note = 'Cap it at 50 invoices.';
  assert.deepEqual(sendDecision(api, waiting, { decision: 'ask_changes', note }), {
    status: 202,
    body: { ok: true },
  });
  const revising = findApproval(api, waiting.id);
  assert.equal(getApprovalState(revising), 'revising');
  assert.equal(revising.replyError, null);
  assert.deepEqual(revising.feedback, [{ text: note, at: NOW.toISOString() }]);
  assert.equal(revising.result, waiting.result);
  const revised = findApproval(api, waiting.id, new Date(NOW.getTime() + MINUTE_MS));
  assert.equal(getApprovalState(revised), 'waiting');
  assert.ok(revised.result !== null && revised.result !== waiting.result);
  assert.match(revised.result, /^## Remind every overdue client at once/);
  assert.equal(revised.replyError, null);
});

test('declining records the note, and the demo answers as the daemon does a decided or unknown approval', () => {
  const api = createDemoApi(NOW);
  const waiting = findWaitingApproval(api);
  const note = 'Not this quarter.';
  assert.deepEqual(sendDecision(api, waiting, { decision: 'decline', note }), {
    status: 202,
    body: { ok: true },
  });
  const declined = findApproval(api, waiting.id);
  assert.equal(getApprovalState(declined), 'declined');
  assert.equal(declined.note, note);
  assert.equal(declined.decidedAt, NOW.toISOString());
  assert.equal(declined.startedRunId, null);
  assert.deepEqual(sendDecision(api, waiting, { decision: 'approve' }), {
    status: 409,
    body: { error: 'This approval is already decided' },
  });
  assert.deepEqual(
    sendDecision(
      api,
      { ...waiting, id: approvalIdSchema.parse('no-such') },
      { decision: 'decline' },
    ),
    {
      status: 404,
      body: { error: 'Approval not found' },
    },
  );
});

test('the same load time gives the same runs, so a reload that keeps it keeps their links', () => {
  const loadedAt = new Date(NOW.getTime() - 20 * MINUTE_MS);
  const runs = listFirstRunKeys(createDemoApi(loadedAt));
  assert.deepEqual(listFirstRunKeys(createDemoApi(loadedAt)), runs);
  assert.notDeepEqual(listFirstRunKeys(createDemoApi(NOW)), runs);
});
