import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMatching } from 'ts-pattern';

import { API_ROUTES, API_STREAM_ROUTES } from 'domains/api/routes';
import type { RoutineDetail, RoutineSummary } from 'domains/routine/types';
import type { RunRecord } from 'domains/run/types';
import type { OneTimeRun } from 'domains/scheduler/types';
import { DAY_MS } from 'utils/date-time';
import { getRoutePath } from 'utils/route';
import type { RouteTarget } from 'utils/route';

import { createDemoApi } from './api';
import type { ApiResponse } from './api';

type RouteKey = keyof typeof API_ROUTES;

interface ContractRequest {
  path: string;
  search?: string;
  body?: unknown;
}

interface Samples {
  routine: RoutineSummary;
  run: RunRecord;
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
  const [routine] = routines;
  const [run] = runs;
  const worktreeRun = runs.find(candidate => candidate.worktree !== null);
  const [oneTimeRun] = routines.flatMap(candidate => getRoutineDetail(candidate).oneTimeRuns);
  assert.ok(routine !== undefined && run !== undefined);
  assert.ok(worktreeRun !== undefined && oneTimeRun !== undefined);
  return { routine, run, worktreeRun, oneTimeRun };
}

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
  sendRunMessage: ({ run }) => ({
    path: getRoutePath(API_ROUTES.sendRunMessage, toRunParams(run)),
    body: { text: 'Look at the flaky test too.' },
  }),
  allowBlockedActions: ({ run }) => ({
    path: getRoutePath(API_ROUTES.allowBlockedActions, toRunParams(run)),
  }),
  sendWaitAction: ({ run }) => ({
    path: getRoutePath(API_ROUTES.sendWaitAction, { ...toRunParams(run), action: 'continue' }),
  }),
  removeRunWorktree: ({ worktreeRun }) => ({
    path: getRoutePath(API_ROUTES.removeRunWorktree, toRunParams(worktreeRun)),
  }),
  getRoutines: () => ({ path: getRoutePath(API_ROUTES.getRoutines, {}) }),
  addRoutine: () => ({
    path: getRoutePath(API_ROUTES.addRoutine, {}),
    body: {
      template: 'review-pull-requests',
      name: 'contract-check',
      cwd: '/Users/demo/app',
      schedule: 'manual',
      agent: 'claude',
      model: null,
      prompt: 'Review the open pull requests.',
    },
  }),
  getRoutine: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.getRoutine, { name: routine.name }),
  }),
  startRoutineRun: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.startRoutineRun, { name: routine.name }),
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
  saveRoutineMemory: ({ routine }) => ({
    path: getRoutePath(API_ROUTES.saveRoutineMemory, { name: routine.name }),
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

test('the demo answers every route it supports, and each GET with its schema', () => {
  const keys = Object.keys(API_ROUTES).filter(checkIsRouteKey);
  for (const key of keys.filter(candidate => !NOT_IN_DEMO.includes(candidate))) {
    const route = API_ROUTES[key];
    const { status, body } = send(route, REQUESTS[key](SAMPLES));
    assert.notEqual(status, 404, `${route.method} ${route.path} answered ${JSON.stringify(body)}`);
    if (isMatching({ method: 'GET' }, route)) {
      assert.equal(status, 200, `${route.method} ${route.path}`);
      assert.ok(route.response.safeParse(body).success, `${route.method} ${route.path}`);
    }
  }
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
