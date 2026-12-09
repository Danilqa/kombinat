import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMatching } from 'ts-pattern';

import { API_ROUTES, API_STREAM_ROUTES } from 'domains/api/routes';
import type { RoutineDetail, RoutineSummary } from 'domains/routine/types';
import { checkCanContinueRun } from 'domains/run/messages';
import { checkIsRunActive, checkIsRunWaiting } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import type { OneTimeRun } from 'domains/scheduler/types';
import { DAY_MS } from 'utils/date-time';
import type { ApiResponse } from 'utils/response';
import { getRoutePath } from 'utils/route';
import type { RouteTarget } from 'utils/route';

import { createDemoApi } from './api';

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
}

const NOW = new Date('2026-12-09T14:00:00.000Z');

const NOT_IN_DEMO: RouteKey[] = ['receiveWebhook', 'skipRelease'];

function send(target: RouteTarget, { path, search = '', body }: ContractRequest): ApiResponse {
  const url = new URL(`${path}${search}`, 'https://kombinat.tech');
  const text = body === undefined ? '' : JSON.stringify(body);
  return createDemoApi(NOW).respond(target.method, url, text, NOW);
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
  assert.ok(routine !== undefined && idleRoutine !== undefined && memoryRoutine !== undefined);
  assert.ok(run !== undefined && messageRun !== undefined && blockedRun !== undefined);
  assert.ok(waitingRun !== undefined && worktreeRun !== undefined && oneTimeRun !== undefined);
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

function toRunParams(run: RunRecord) {
  return { routine: run.routine, id: run.id };
}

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
  getRun: ({ run }) => ({ path: getRoutePath(API_ROUTES.getRun, toRunParams(run)) }),
  getRunTranscript: ({ run }) => ({
    path: getRoutePath(API_ROUTES.getRunTranscript, toRunParams(run)),
  }),
  sendRunMessage: ({ messageRun }) => ({
    path: getRoutePath(API_ROUTES.sendRunMessage, toRunParams(messageRun)),
    body: { text: 'Look at the flaky test too.' },
  }),
  allowBlockedActions: ({ blockedRun }) => ({
    path: getRoutePath(API_ROUTES.allowBlockedActions, toRunParams(blockedRun)),
  }),
  sendWaitAction: ({ waitingRun }) => ({
    path: getRoutePath(API_ROUTES.sendWaitAction, {
      ...toRunParams(waitingRun),
      action: 'continue',
    }),
  }),
  removeRunWorktree: ({ worktreeRun }) => ({
    path: getRoutePath(API_ROUTES.removeRunWorktree, toRunParams(worktreeRun)),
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
    body: { runs: [toRunParams(run)] },
  }),
  setNotifyLevel: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.setNotifyLevel, { name: routine.name }),
    body: { level: 'every_run' },
  }),
  getInsights: () => ({ path: getRoutePath(API_ROUTES.getInsights, {}), search: '?days=7' }),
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
