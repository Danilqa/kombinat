import { match } from 'ts-pattern';

import { API_ROUTES } from 'domains/api/routes';
import { CLAUDE_MODELS } from 'domains/agent/constants';
import { findLatestAnswer } from 'domains/approval/answer';
import { APPROVAL_NOT_FOUND_ERROR } from 'domains/approval/constants';
import { decideApproval } from 'domains/approval/decision';
import { approvalIdSchema, type ApprovalId } from 'domains/approval/ids';
import {
  addApprovalRequest,
  type ApprovalRequest,
  applyApprovalDecision,
  checkIsWaiting,
  checkIsWaitingToStart,
  keepLiveApprovals,
  markApprovalStarted,
} from 'domains/approval/records';
import type { Approval, ApprovalRecord } from 'domains/approval/types';
import type { AgentOption, PlanUsage } from 'domains/agent/types';
import { checkHasAccount } from 'domains/agent/utils';
import { CALENDAR_RANGE_ERROR } from 'domains/calendar/constants';
import { buildPlanForecasts } from 'domains/calendar/forecast';
import { buildCalendar, parseCalendarRange } from 'domains/calendar/utils';
import type { AccountStatus, DaemonStatus } from 'domains/daemon/types';
import type { InboxState, NotifyLevels } from 'domains/inbox/types';
import {
  changeNotifyLevel,
  decideNotifyLevel,
  keepNotifyLevelsOf,
} from 'domains/inbox/notifications';
import { addReadRuns, decideMarkRunsRead, listUnreadRuns } from 'domains/inbox/unread-runs';
import { INSIGHTS_PERIOD_ERROR } from 'domains/insights/constants';
import { buildInsights, parseInsightsPeriod } from 'domains/insights/utils';
import type { ReleaseUpdate } from 'domains/release/types';
import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import { countChangedLines, decideSaveMemory } from 'domains/routine/memory';
import { getRoutineExistsError } from 'domains/routine/name';
import { decideCancelOneTimeRun, decideScheduleOneTimeRun } from 'domains/routine/one-time-runs';
import { decideCancelQueuedRun } from 'domains/routine/queue';
import { decideStartRun } from 'domains/routine/start-run';
import { buildRoutineSummary, type RoutineSettings } from 'domains/routine/summary';
import type {
  ChainLink,
  RoutineDetail,
  RoutineMemory,
  RoutineSummary,
} from 'domains/routine/types';
import { checkMeetsChainCondition, listChain } from 'domains/routine/chain';
import { getUnknownRoutineError } from 'domains/routine/utils';
import { decideAllowBlockedActions } from 'domains/run/blocked-actions';
import { RUN_NOT_FOUND_ERROR } from 'domains/run/constants';
import { runIdSchema, type RunId } from 'domains/run/ids';
import { decideRunMessage } from 'domains/run/messages';
import { findExpiredRuns } from 'domains/run/retention';
import { createRunId } from 'domains/run/run-id';
import { checkIsSameRun, toRunKey } from 'domains/run/run-key';
import { filterRuns, paginateRuns, parseRunsPageQuery } from 'domains/run/runs-page';
import { checkIsRunActive, checkIsRunAtWork, checkIsWebhookTrigger } from 'domains/run/status';
import { buildTokenUsages } from 'domains/run/tokens';
import type { QueueEntry, QueuedRun, RunKey, RunRecord, TokenUsage } from 'domains/run/types';
import { decideWaitAction } from 'domains/run/wait-action';
import { decideRemoveWorktree } from 'domains/run/worktree';
import { DEFAULT_SETTINGS } from 'domains/settings/constants';
import type { Settings } from 'domains/settings/types';
import { decideUpdateSettings } from 'domains/settings/utils';
import type { MessageTiming } from 'domains/transcript/types';
import { webhookCallIdSchema } from 'domains/webhook/ids';
import type { WebhookCall } from 'domains/webhook/types';
import { findExpiredWebhookCalls } from 'domains/webhook/utils';
import type { OneTimeRun } from 'domains/scheduler/types';
import { addOneTimeRun, listRoutineOneTimeRuns, removeOneTimeRun } from 'domains/scheduler/utils';
import { decideAddRoutine } from 'domains/template/add-routine';
import { ROUTINE_TEMPLATES } from 'domains/template/templates';
import { DAY_MS, HOUR_MS, MINUTE_MS } from 'utils/date-time';
import { checkIsApiError, failWith, NOT_FOUND_ERROR, ok, type ApiResponse } from 'utils/response';
import { dispatchRoute, toPathSegments } from 'utils/route';
import type { RouteHandlers, RouteTable } from 'utils/route';

import { HOME, STATE_DIR } from './constants';
import { createDemoHistory, type DemoRunDecision } from './history';
import { createRandom, type Random } from './random';
import { demoRoutines } from './sample';
import type { DemoQueuedWebhook, DemoRoutine, DemoWebhookCall } from './sample/types';
import { toTemplateRoutine } from './templates';

interface DemoRequest {
  url: URL;
  body: string;
  now: Date;
}

type DemoHandlers<Routes extends RouteTable<Routes>> = RouteHandlers<
  Routes,
  DemoRequest,
  ApiResponse
>;

export interface DemoApi {
  respond(method: string, url: URL, body: string, now?: Date): ApiResponse;
}

const DAEMON_UPTIME_MS = (3 * 24 + 4) * HOUR_MS;
const TICK_MS = 30_000;
const LAST_LOOK_MS = DAY_MS;

const AGENT_OPTIONS: AgentOption[] = [
  { name: 'claude', isInstalled: true, models: CLAUDE_MODELS },
  { name: 'codex', isInstalled: true, models: ['gpt-5.5', 'gpt-5.4'] },
];

// The public demo announces no update, so visitors never read of a release that does not exist.
const RELEASE_UPDATE: ReleaseUpdate = {
  installedVersion: null,
  releases: [],
  skippedVersion: null,
  updateCommand: null,
};

const respondNotInDemo = (): ApiResponse => failWith(NOT_FOUND_ERROR);

function createFreeRunId(at: Date, taken: Set<RunId>, random: Random = Math.random): RunId {
  const id = createRunId(at, candidate => taken.has(candidate), random);
  taken.add(id);
  return id;
}

function toQueuedWebhook(
  { minutesAgo, payload }: DemoQueuedWebhook,
  routine: RoutineName,
  loadedAt: Date,
  taken: Set<RunId>,
): QueueEntry {
  const queuedAt = new Date(loadedAt.getTime() - minutesAgo * MINUTE_MS);
  return {
    routine,
    id: createFreeRunId(queuedAt, taken, createRandom(`${routine}/${queuedAt.toISOString()}`)),
    trigger: 'webhook',
    scheduledFor: null,
    maxParallel: 1,
    queuedAt: queuedAt.toISOString(),
    startedAfter: null,
    flowRun: null,
    conversation: null,
    bytes: new TextEncoder().encode(payload).length,
    preview: payload,
  };
}

const toQueueEntry = (queued: QueuedRun): QueueEntry => ({ ...queued, bytes: null, preview: null });

function toWebhookCall(
  receivedAt: Date,
  call: Omit<DemoWebhookCall, 'minutesAgo'>,
  runId: RunId | null,
): WebhookCall {
  return {
    id: webhookCallIdSchema.parse(String(receivedAt.getTime()).padStart(15, '0')),
    receivedAt: receivedAt.toISOString(),
    outcome: call.outcome,
    status: call.status,
    source: 'request',
    runId,
    reason: call.reason ?? null,
    bytes: new TextEncoder().encode(call.payload).length,
    preview: call.payload,
  };
}

function toOneTimeRun(routine: DemoRoutine, minutesAhead: number, loadedAt: Date): OneTimeRun {
  const at = new Date(loadedAt.getTime() + minutesAhead * MINUTE_MS);
  at.setSeconds(0, 0);
  return { routine: routine.name, at: at.toISOString() };
}

type RunLimits = Pick<
  RoutineSettings,
  | 'timeoutMinutes'
  | 'retries'
  | 'runs'
  | 'maxParallel'
  | 'worktree'
  | 'maxBudgetUsd'
  | 'maxBudgetTokens'
>;

function toRunLimits(routine: DemoRoutine): RunLimits {
  return {
    timeoutMinutes: routine.timeoutMinutes,
    retries: routine.retries ?? 0,
    runs: routine.runs ?? 1,
    maxParallel: routine.maxParallel ?? 1,
    worktree: routine.worktree ?? false,
    maxBudgetUsd: routine.maxBudgetUsd,
    maxBudgetTokens: routine.maxBudgetTokens ?? null,
  };
}

function toChainSettings(
  routine: DemoRoutine,
): Pick<RoutineSettings, 'startsAfter' | 'startsWhen' | 'approval'> {
  return {
    startsAfter: routine.startsAfter ?? null,
    startsWhen: routine.startsAfter === undefined ? null : (routine.startsWhen ?? 'succeeds'),
    approval: routine.approval ?? false,
  };
}

function toRoutineSettings(routine: DemoRoutine): RoutineSettings {
  return {
    name: routine.name,
    description: routine.description,
    schedule: routine.schedule,
    enabled: routine.enabled,
    group: null,
    webhook: routine.webhook ?? false,
    webhookGate: routine.webhookGate ?? null,
    poll: null,
    pollMinutes: null,
    check: routine.check?.command ?? null,
    agent: routine.agent,
    account: null,
    model: routine.model,
    fallbackModel: routine.fallbackModel ?? null,
    effort: routine.effort,
    permissionMode: routine.permissionMode,
    command: routine.command,
    cwd: routine.cwd,
    ...toRunLimits(routine),
    memory: checkHasMemory(routine),
    metrics: [],
    ...toChainSettings(routine),
  };
}

function toApprovalId(nextRoutine: RoutineName, reviewedRun: RunKey): ApprovalId {
  return approvalIdSchema.parse(`${nextRoutine}-${reviewedRun.id}`);
}

// Stands in for memory: true, which only the routines with sample notes have.
function checkHasMemory(routine: DemoRoutine): boolean {
  return routine.memory !== undefined;
}

function getMemoryFile(routine: DemoRoutine): string {
  return `${STATE_DIR}/memory/${routine.name}.md`;
}

// The sample notes come from the last run that finished before the visitor came.
function toDemoMemory(routine: DemoRoutine, runs: RunRecord[]): RoutineMemory {
  const lastRun = runs.find(run => run.routine === routine.name && run.endedAt !== null);
  const file = getMemoryFile(routine);
  if (routine.memory === undefined || lastRun === undefined || lastRun.endedAt === null) {
    return { text: '', file, change: null };
  }
  const { text, added, removed } = routine.memory;
  return {
    text,
    file,
    change: { at: lastRun.endedAt, by: 'run', runId: lastRun.id, added, removed },
  };
}

export function createDemoApi(loadedAt = new Date()): DemoApi {
  const routines = [...demoRoutines];
  const history = createDemoHistory(routines, loadedAt);
  const daemonStartedAt = new Date(loadedAt.getTime() - DAEMON_UPTIME_MS);
  const fromLoad = (minutes: number) =>
    new Date(loadedAt.getTime() + minutes * MINUTE_MS).toISOString();
  let settings: Settings = DEFAULT_SETTINGS;
  let inbox: InboxState = {
    since: new Date(loadedAt.getTime() - LAST_LOOK_MS).toISOString(),
    readRuns: [],
  };
  let notify: NotifyLevels = {};
  let queuedRuns: QueuedRun[] = [];
  let oneTimeRuns = routines
    .flatMap(routine =>
      (routine.oneTimeRuns ?? []).map(({ minutesAhead }) =>
        toOneTimeRun(routine, minutesAhead, loadedAt),
      ),
    )
    .reduce((runs: OneTimeRun[], run) => addOneTimeRun(runs, run), []);
  const runsAtLoad = history.listRuns(loadedAt);
  const memories = new Map(
    routines.map(routine => [routine.name, toDemoMemory(routine, runsAtLoad)]),
  );
  const queues = new Map(
    routines.map(routine => {
      const taken = new Set(
        runsAtLoad.filter(run => run.routine === routine.name).map(run => run.id),
      );
      const queue = (routine.queuedWebhooks ?? []).map(webhook =>
        toQueuedWebhook(webhook, routine.name, loadedAt, taken),
      );
      return [routine.name, queue];
    }),
  );
  let approvals: ApprovalRecord[] = [];
  requestApprovals(runsAtLoad);
  approvals = history.listDecisions(loadedAt).reduce(withDecision, approvals);

  function listRuns(now: Date): RunRecord[] {
    const runs = history.listRuns(now);
    if (settings.runRetentionDays === null) return runs;
    const expired = new Set(findExpiredRuns(runs, settings.runRetentionDays, now));
    return runs.filter(run => !expired.has(run));
  }

  function findRun(routine: RoutineName, id: RunId, now: Date): RunRecord | null {
    return listRuns(now).find(run => run.routine === routine && run.id === id) ?? null;
  }

  function listRoutineRuns(routine: DemoRoutine, now: Date): RunRecord[] {
    return listRuns(now).filter(run => run.routine === routine.name);
  }

  // The sample webhooks wait only while the routine's sample run works.
  function listQueue(routine: DemoRoutine, routineRuns: RunRecord[]): QueueEntry[] {
    const isRunning = routineRuns.some(checkIsRunActive);
    return [
      ...(isRunning ? (queues.get(routine.name) ?? []) : []),
      ...queuedRuns.filter(queued => queued.routine === routine.name).map(toQueueEntry),
    ];
  }

  function listWebhookCalls(routine: DemoRoutine, now: Date): WebhookCall[] {
    const runs = listRoutineRuns(routine, now);
    const started = (routine.webhookRuns ?? []).flatMap(({ minutesAgo, payload = '' }) => {
      const receivedAt = new Date(loadedAt.getTime() - minutesAgo * MINUTE_MS);
      const run = runs.find(candidate =>
        match(candidate.trigger)
          .with('webhook', () => candidate.startedAt === receivedAt.toISOString())
          .otherwise(() => false),
      );
      return run === undefined
        ? []
        : [toWebhookCall(receivedAt, { outcome: 'started', status: 200, payload }, run.id)];
    });
    const queued = listQueue(routine, runs)
      .filter(entry => checkIsWebhookTrigger(entry.trigger))
      .map(webhook =>
        toWebhookCall(
          new Date(webhook.queuedAt),
          { outcome: 'queued', status: 200, payload: webhook.preview ?? '' },
          webhook.id,
        ),
      );
    const others = (routine.webhookCalls ?? []).map(({ minutesAgo, ...call }) =>
      toWebhookCall(new Date(loadedAt.getTime() - minutesAgo * MINUTE_MS), call, null),
    );
    const calls = [...started, ...queued, ...others].sort((a, b) =>
      b.receivedAt.localeCompare(a.receivedAt),
    );
    if (settings.runRetentionDays === null) return calls;
    const expired = new Set(findExpiredWebhookCalls(calls, settings.runRetentionDays, now));
    return calls.filter(call => !expired.has(call));
  }

  function readLatestAnswer(run: RunRecord, now: Date): string | null {
    return findLatestAnswer(run, history.getTranscript(run.routine, run.id, now)?.items ?? []);
  }

  function withDecision(
    records: ApprovalRecord[],
    { run: reviewedRun, decision, decidedAt }: DemoRunDecision,
  ): ApprovalRecord[] {
    const record = records.find(candidate => checkIsSameRun(candidate.reviewedRun, reviewedRun));
    if (record === undefined) return records;
    const run = runsAtLoad.find(candidate => checkIsSameRun(candidate, reviewedRun)) ?? null;
    const result = run === null ? null : readLatestAnswer(run, loadedAt);
    const decided = applyApprovalDecision(record, decision, result, decidedAt);
    const decidedRecords = records.map(candidate => (candidate === record ? decided : candidate));
    const started = runsAtLoad.find(
      candidate =>
        candidate.routine === record.nextRoutine &&
        candidate.startedAfter !== null &&
        checkIsSameRun(candidate.startedAfter, reviewedRun),
    );
    return started === undefined
      ? decidedRecords
      : markApprovalStarted(decidedRecords, record.id, started.id);
  }

  function listApprovalRequests(routine: DemoRoutine, runs: RunRecord[]): ApprovalRequest[] {
    const { startsAfter } = routine;
    if (routine.approval !== true || startsAfter === undefined || !routine.enabled) return [];
    const condition = routine.startsWhen ?? 'succeeds';
    return runs.flatMap(run =>
      run.routine !== startsAfter ||
      run.endedAt === null ||
      !checkMeetsChainCondition(run, condition)
        ? []
        : [
            {
              id: toApprovalId(routine.name, run),
              nextRoutine: routine.name,
              reviewedRun: toRunKey(run),
              requestedAt: run.endedAt,
            },
          ],
    );
  }

  function requestApprovals(runs: RunRecord[]): void {
    const oldestFirst = runs.toReversed();
    const requests = routines.flatMap(routine => listApprovalRequests(routine, oldestFirst));
    approvals = keepLiveApprovals(
      requests.reduce(addApprovalRequest, approvals),
      routines.map(toRoutineSettings),
      reviewedRun => runs.some(run => checkIsSameRun(run, reviewedRun)),
    );
  }

  function startApprovedRuns(now: Date): void {
    for (const record of approvals.filter(checkIsWaitingToStart)) {
      const routine = routines.find(candidate => candidate.name === record.nextRoutine);
      if (routine === undefined || !routine.enabled) continue;
      const isBusy =
        queuedRuns.some(queued => queued.routine === routine.name) ||
        listRoutineRuns(routine, now).some(checkIsRunActive);
      if (isBusy) continue;
      const runId = history.startApprovedRun(routine, record.reviewedRun, now);
      approvals = markApprovalStarted(approvals, record.id, runId);
    }
  }

  function toApproval(record: ApprovalRecord, runs: RunRecord[], now: Date): Approval {
    const run = runs.find(candidate => checkIsSameRun(candidate, record.reviewedRun)) ?? null;
    const result =
      checkIsWaiting(record) && run !== null ? readLatestAnswer(run, now) : record.result;
    return { ...record, result, run, replyError: null };
  }

  function getApprovals(now: Date): ApiResponse {
    const runs = listRuns(now);
    requestApprovals(runs);
    return ok({ approvals: approvals.map(record => toApproval(record, runs, now)) });
  }

  function decide(id: ApprovalId, body: string, now: Date): ApiResponse {
    const runs = listRuns(now);
    requestApprovals(runs);
    const record = approvals.find(candidate => candidate.id === id);
    if (record === undefined) return failWith(APPROVAL_NOT_FOUND_ERROR);
    const { reviewedRun } = record;
    const run = runs.find(candidate => checkIsSameRun(candidate, reviewedRun)) ?? null;
    const nextRoutine = routines.find(routine => routine.name === record.nextRoutine);
    const plan = decideApproval(body, {
      approval: record,
      run,
      isNextRoutineEnabled: nextRoutine?.enabled ?? false,
      checkIsReviewedRoutineRunning: () =>
        runs.some(
          candidate => candidate.routine === reviewedRun.routine && checkIsRunActive(candidate),
        ),
    });
    if (checkIsApiError(plan)) return failWith(plan);
    const result = run === null ? null : readLatestAnswer(run, now);
    approvals = approvals.map(candidate =>
      candidate.id === id ? applyApprovalDecision(candidate, plan, result, now) : candidate,
    );
    match(plan)
      .with({ decision: 'ask_changes' }, ({ message }) => {
        if (run !== null) history.askForChanges(run.routine, run.id, message, now);
      })
      .with({ decision: 'approve' }, () => startApprovedRuns(now))
      .with({ decision: 'decline' }, () => undefined)
      .exhaustive();
    return { status: 202, body: { ok: true } };
  }

  function getTokenUsages(now: Date, runs = listRuns(now)): Map<RoutineName, TokenUsage | null> {
    const usages = buildTokenUsages(
      routines.map(routine => runs.filter(run => run.routine === routine.name)),
      now,
    );
    return new Map(routines.map((routine, index) => [routine.name, usages[index] ?? null]));
  }

  // Takes the runs of all routines, so a list of summaries builds them once.
  function getSummary(
    routine: DemoRoutine,
    now: Date,
    runs = listRuns(now),
    tokenUsages = getTokenUsages(now, runs),
  ): RoutineSummary {
    const routineRuns = runs.filter(run => run.routine === routine.name);
    return buildRoutineSummary({
      settings: toRoutineSettings(routine),
      runs: routineRuns,
      oneTimeRuns: listRoutineOneTimeRuns(oneTimeRuns, routine.name),
      lastSkip: history.listSkips(routine, now).at(-1) ?? null,
      queue: listQueue(routine, routineRuns),
      tokenUsage: tokenUsages.get(routine.name) ?? null,
      isStarting: false,
      file: `routines/${routine.name}.md`,
      now,
    });
  }

  function withRoutine(
    name: RoutineName,
    respond: (routine: DemoRoutine) => ApiResponse,
  ): ApiResponse {
    const routine = routines.find(candidate => candidate.name === name);
    return routine === undefined ? failWith(getUnknownRoutineError(name)) : respond(routine);
  }

  // The demo team runs every routine on one Claude subscription, and its session is nearly used up.
  const planUsage: PlanUsage = {
    updatedAt: fromLoad(-6),
    session: { usedRatio: 0.93, resetsAt: fromLoad(2 * 60 + 14) },
    week: { usedRatio: 0.58, resetsAt: fromLoad((3 * 24 + 5) * 60) },
  };

  function getAccountStatuses(): AccountStatus[] {
    const users = routines.filter(routine => checkHasAccount(routine.agent));
    return [{ name: null, routines: users.length, claudeUsage: planUsage }];
  }

  function getStatus(now: Date): DaemonStatus {
    const running = listRuns(now).filter(checkIsRunAtWork).length;
    return {
      pid: 48213,
      startedAt: daemonStartedAt.toISOString(),
      lastTickAt: new Date(Math.floor(now.getTime() / TICK_MS) * TICK_MS).toISOString(),
      routinesDir: `${HOME}/kombinat/routines`,
      stateDir: STATE_DIR,
      claudeBin: `${HOME}/.local/bin/claude`,
      codexBin: '/opt/homebrew/bin/codex',
      maxConcurrentRuns: 2,
      running,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      now: now.toISOString(),
      disk: { freeBytes: 182_400_000_000, totalBytes: 494_380_000_000 },
      cpuLoad: running > 0 ? 0.46 : 0.07,
      claudeUsage: null,
      accounts: getAccountStatuses(),
    };
  }

  function getChain(routine: DemoRoutine, now: Date, runs: RunRecord[]): ChainLink[] {
    const tokenUsages = getTokenUsages(now, runs);
    const summaries = routines.map(candidate => getSummary(candidate, now, runs, tokenUsages));
    return listChain(summaries, routine.name).map(link => ({
      name: link.name,
      scheduleHuman: link.scheduleHuman,
      startsAfter: link.startsAfter,
      startsWhen: link.startsWhen,
      approval: link.approval,
      lastRun: link.lastRun,
    }));
  }

  function getRoutineDetail(routine: DemoRoutine, now: Date): RoutineDetail {
    const runs = listRuns(now);
    return {
      ...getSummary(routine, now, runs),
      prompt: routine.prompt,
      skips: history.listSkips(routine, now),
      queue: listQueue(routine, listRoutineRuns(routine, now)),
      webhookCalls: listWebhookCalls(routine, now),
      oneTimeRuns: listRoutineOneTimeRuns(oneTimeRuns, routine.name),
      memoryNotes: checkHasMemory(routine) ? (memories.get(routine.name) ?? null) : null,
      chain: getChain(routine, now, runs),
    };
  }

  // The daemon's tick, run on each request instead of every 30 s.
  function startDueOneTimeRuns(now: Date): void {
    for (const oneTimeRun of oneTimeRuns) {
      const scheduledFor = new Date(oneTimeRun.at);
      if (scheduledFor > now) continue;
      const routine = routines.find(candidate => candidate.name === oneTimeRun.routine);
      if (routine === undefined || !routine.enabled) {
        oneTimeRuns = removeOneTimeRun(oneTimeRuns, oneTimeRun);
        continue;
      }
      if (listRoutineRuns(routine, now).some(checkIsRunActive)) continue;
      history.startRun(routine, now, scheduledFor);
      oneTimeRuns = removeOneTimeRun(oneTimeRuns, oneTimeRun);
    }
  }

  // The daemon's tick for the runs of a start that wait for a slot.
  function startQueuedRuns(now: Date): void {
    for (const queued of queuedRuns) {
      const routine = routines.find(candidate => candidate.name === queued.routine);
      if (routine === undefined) continue;
      const activeCount = listRoutineRuns(routine, now).filter(checkIsRunActive).length;
      if (activeCount >= queued.maxParallel) continue;
      history.startRun(routine, now);
      queuedRuns = queuedRuns.filter(candidate => candidate !== queued);
    }
  }

  function scheduleOneTimeRun(routine: DemoRoutine, body: string, now: Date): ApiResponse {
    const change = decideScheduleOneTimeRun(body, {
      routine: routine.name,
      isEnabled: routine.enabled,
      oneTimeRuns,
      now,
    });
    if (checkIsApiError(change)) return failWith(change);
    oneTimeRuns = change.oneTimeRuns;
    return ok({ ok: true });
  }

  function cancelOneTimeRun(routine: DemoRoutine, body: string): ApiResponse {
    const change = decideCancelOneTimeRun(body, { routine: routine.name, oneTimeRuns });
    if (checkIsApiError(change)) return failWith(change);
    oneTimeRuns = change.oneTimeRuns;
    return ok({ ok: true });
  }

  function saveMemory(routine: DemoRoutine, body: string, now: Date): ApiResponse {
    const notes = decideSaveMemory(body, {
      routine: routine.name,
      hasMemory: checkHasMemory(routine),
    });
    if (checkIsApiError(notes)) return failWith(notes);
    const before = memories.get(routine.name)?.text ?? '';
    const text = notes.text.replace(/\r\n/g, '\n').trim();
    if (text !== before) {
      memories.set(routine.name, {
        text,
        file: getMemoryFile(routine),
        change: {
          at: now.toISOString(),
          by: 'user',
          runId: null,
          ...countChangedLines(before, text),
        },
      });
    }
    return ok({ ok: true });
  }

  function addRoutine(body: string, now: Date): ApiResponse {
    const toAdd = decideAddRoutine(body, ROUTINE_TEMPLATES);
    if (checkIsApiError(toAdd)) return failWith(toAdd);
    const { template, name, choices } = toAdd;
    if (routines.some(routine => routine.name === name)) {
      return failWith(getRoutineExistsError(name));
    }
    const routine = toTemplateRoutine(template, { ...choices, name });
    routines.push(routine);
    history.addRoutine(routine, now);
    if (template.memory)
      memories.set(name, { text: '', file: getMemoryFile(routine), change: null });
    return { status: 201, body: { ok: true, name, file: `routines/${name}.md` } };
  }

  function startRun(routine: DemoRoutine, body: string, now: Date): ApiResponse {
    const start = decideStartRun(body, {
      routine: routine.name,
      runs: routine.runs ?? 1,
      maxParallel: routine.maxParallel ?? 1,
      checkIsRunning: () =>
        queuedRuns.some(queued => queued.routine === routine.name) ||
        listRoutineRuns(routine, now).some(checkIsRunActive),
    });
    if (checkIsApiError(start)) return failWith(start);
    const { runs, maxParallel } = start;
    const runId = history.startRun(routine, now);
    const taken = new Set([runId, ...listRoutineRuns(routine, now).map(run => run.id)]);
    queuedRuns = [
      ...queuedRuns,
      ...Array.from({ length: runs - 1 }, () => ({
        routine: routine.name,
        id: createFreeRunId(now, taken),
        trigger: 'manual' as const,
        scheduledFor: null,
        maxParallel,
        queuedAt: now.toISOString(),
        startedAfter: null,
        flowRun: null,
        conversation: null,
      })),
    ];
    startQueuedRuns(now);
    return { status: 202, body: { ok: true, runId } };
  }

  function cancelQueuedRuns(routine: DemoRoutine): ApiResponse {
    queuedRuns = queuedRuns.filter(queued => queued.routine !== routine.name);
    queues.set(routine.name, []);
    return ok({ ok: true });
  }

  function cancelQueuedRun(routine: DemoRoutine, id: RunId, now: Date): ApiResponse {
    const queued = decideCancelQueuedRun(id, {
      routine: routine.name,
      queuedRuns: listQueue(routine, listRoutineRuns(routine, now)),
    });
    if (checkIsApiError(queued)) return failWith(queued);
    queuedRuns = queuedRuns.filter(
      candidate => candidate.routine !== queued.routine || candidate.id !== queued.id,
    );
    queues.set(
      routine.name,
      (queues.get(routine.name) ?? []).filter(candidate => candidate.id !== queued.id),
    );
    return ok({ ok: true });
  }

  function sendMessage(routine: DemoRoutine, run: RunRecord, body: string, now: Date): ApiResponse {
    const plan = decideRunMessage(body, {
      routine: routine.name,
      run,
      checkIsRoutineRunning: () => listRoutineRuns(routine, now).some(checkIsRunActive),
    });
    if (checkIsApiError(plan)) return failWith(plan);
    const timing = match(plan)
      .with({ delivery: 'queue' }, queued => queued.timing)
      .with({ delivery: 'reply' }, (): MessageTiming => 'after_run')
      .exhaustive();
    history.sendMessage(routine.name, run.id, plan.text, timing, now);
    return { status: 202, body: { ok: true } };
  }

  function allowBlockedActions(routine: DemoRoutine, run: RunRecord, now: Date): ApiResponse {
    const allowed = decideAllowBlockedActions({
      routine: routine.name,
      run,
      checkIsRoutineRunning: () => listRoutineRuns(routine, now).some(checkIsRunActive),
    });
    if (checkIsApiError(allowed)) return failWith(allowed);
    history.allowBlockedActions(routine.name, run.id, allowed.message, now);
    return { status: 202, body: { ok: true } };
  }

  function sendWaitAction(run: RunRecord, action: string, now: Date): ApiResponse {
    const request = decideWaitAction(action, { run, isRunnerAlive: true });
    if (checkIsApiError(request)) return failWith(request);
    history.sendWaitAction(run.routine, run.id, request.action, now);
    return { status: 202, body: { ok: true } };
  }

  function removeWorktree(run: RunRecord): ApiResponse {
    const removal = decideRemoveWorktree(run);
    if (checkIsApiError(removal)) return failWith(removal);
    history.removeWorktree(run.routine, run.id);
    return ok({ ok: true });
  }

  function getRunsPage(url: URL, now: Date): ApiResponse {
    const query = parseRunsPageQuery(url.searchParams);
    if (checkIsApiError(query)) return failWith(query);
    const toPage = (runs: RunRecord[]) => ok(paginateRuns(filterRuns(runs, query), query.cursor));
    if (query.routine === null) return toPage(listRuns(now));
    return withRoutine(query.routine, routine => toPage(listRoutineRuns(routine, now)));
  }

  function getInsights(url: URL, now: Date): ApiResponse {
    const days = parseInsightsPeriod(url.searchParams);
    if (days === null) return failWith(INSIGHTS_PERIOD_ERROR);
    return ok(buildInsights(listRuns(now), days, now, settings.runRetentionDays));
  }

  function getCalendar(url: URL, now: Date): ApiResponse {
    const range = parseCalendarRange(url.searchParams);
    if (range === null) return failWith(CALENDAR_RANGE_ERROR);
    return ok(buildCalendar(routines, listRuns(now), oneTimeRuns, range.from, range.to, now));
  }

  function getPlanForecasts(now: Date): ApiResponse {
    const accountRoutines = routines.map(routine => ({ ...routine, account: null }));
    return ok(
      buildPlanForecasts(accountRoutines, listRuns(now), oneTimeRuns, () => planUsage, now),
    );
  }

  function updateSettings(body: string): ApiResponse {
    const change = decideUpdateSettings(body);
    if (checkIsApiError(change)) return failWith(change);
    settings = change.settings;
    return ok(settings);
  }

  function markRunsRead(body: string, now: Date): ApiResponse {
    const request = decideMarkRunsRead(body);
    if (checkIsApiError(request)) return failWith(request);
    inbox = addReadRuns(inbox, request.runs, listRuns(now));
    return ok({ ok: true });
  }

  function setNotifyLevel(routine: DemoRoutine, body: string): ApiResponse {
    const request = decideNotifyLevel(body);
    if (checkIsApiError(request)) return failWith(request);
    notify = changeNotifyLevel(notify, routine.name, request.level);
    return ok({ ok: true });
  }

  const handlers: DemoHandlers<typeof API_ROUTES> = {
    getAgents: () => ok(AGENT_OPTIONS),
    getDaemonStatus: (_, { now }) => ok(getStatus(now)),
    getSettings: () => ok(settings),
    updateSettings: (_, { body }) => updateSettings(body),
    getReleaseUpdate: () => ok(RELEASE_UPDATE),
    skipRelease: respondNotInDemo,
    getRunsPage: (_, { url, now }) => getRunsPage(url, now),
    getRun: ({ routine, id }, { now }) => {
      const run = findRun(routineNameSchema.parse(routine), runIdSchema.parse(id), now);
      return run === null ? failWith(RUN_NOT_FOUND_ERROR) : ok(run);
    },
    getRunTranscript: ({ routine, id }, { now }) => {
      const run = findRun(routineNameSchema.parse(routine), runIdSchema.parse(id), now);
      const transcript = run && history.getTranscript(run.routine, run.id, now);
      return transcript === null ? failWith(RUN_NOT_FOUND_ERROR) : ok(transcript);
    },
    sendRunMessage: ({ routine: name, id }, { body, now }) =>
      withRoutine(routineNameSchema.parse(name), routine => {
        const run = findRun(routine.name, runIdSchema.parse(id), now);
        return run === null ? failWith(RUN_NOT_FOUND_ERROR) : sendMessage(routine, run, body, now);
      }),
    allowBlockedActions: ({ routine: name, id }, { now }) =>
      withRoutine(routineNameSchema.parse(name), routine => {
        const run = findRun(routine.name, runIdSchema.parse(id), now);
        return run === null
          ? failWith(RUN_NOT_FOUND_ERROR)
          : allowBlockedActions(routine, run, now);
      }),
    sendWaitAction: ({ routine, id, action }, { now }) => {
      const run = findRun(routineNameSchema.parse(routine), runIdSchema.parse(id), now);
      return run === null ? failWith(RUN_NOT_FOUND_ERROR) : sendWaitAction(run, action, now);
    },
    removeRunWorktree: ({ routine, id }, { now }) => {
      const run = findRun(routineNameSchema.parse(routine), runIdSchema.parse(id), now);
      return run === null ? failWith(RUN_NOT_FOUND_ERROR) : removeWorktree(run);
    },
    getRoutines: (_, { now }) => {
      const runs = listRuns(now);
      const tokenUsages = getTokenUsages(now, runs);
      return ok(routines.map(routine => getSummary(routine, now, runs, tokenUsages)));
    },
    addRoutine: (_, { body, now }) => addRoutine(body, now),
    getRoutine: ({ name }, { now }) =>
      withRoutine(routineNameSchema.parse(name), routine => ok(getRoutineDetail(routine, now))),
    startRoutineRun: ({ name }, { body, now }) =>
      withRoutine(routineNameSchema.parse(name), routine => startRun(routine, body, now)),
    cancelQueuedRuns: ({ name }) => withRoutine(routineNameSchema.parse(name), cancelQueuedRuns),
    cancelQueuedRun: ({ name, id }, { now }) =>
      withRoutine(routineNameSchema.parse(name), routine =>
        cancelQueuedRun(routine, runIdSchema.parse(id), now),
      ),
    scheduleOneTimeRun: ({ name }, { body, now }) =>
      withRoutine(routineNameSchema.parse(name), routine => scheduleOneTimeRun(routine, body, now)),
    cancelOneTimeRun: ({ name }, { body }) =>
      withRoutine(routineNameSchema.parse(name), routine => cancelOneTimeRun(routine, body)),
    saveRoutineMemory: ({ name }, { body, now }) =>
      withRoutine(routineNameSchema.parse(name), routine => saveMemory(routine, body, now)),
    receiveWebhook: respondNotInDemo,
    getCalendar: (_, { url, now }) => getCalendar(url, now),
    getPlanForecasts: (_, { now }) => getPlanForecasts(now),
    getInbox: (_, { now }) =>
      ok({
        runs: listUnreadRuns(listRuns(now), inbox),
        notify: keepNotifyLevelsOf(
          notify,
          routines.map(routine => routine.name),
        ),
      }),
    markRunsRead: (_, { body, now }) => markRunsRead(body, now),
    setNotifyLevel: ({ name }, { body }) =>
      withRoutine(routineNameSchema.parse(name), routine => setNotifyLevel(routine, body)),
    getInsights: (_, { url, now }) => getInsights(url, now),
    getApprovals: (_, { now }) => getApprovals(now),
    decideApproval: ({ id }, { body, now }) => decide(approvalIdSchema.parse(id), body, now),
  };

  return {
    respond(method, url, body, now = new Date()) {
      const segments = toPathSegments(url.pathname).map(decodeURIComponent);
      startDueOneTimeRuns(now);
      startQueuedRuns(now);
      startApprovedRuns(now);
      return (
        dispatchRoute(API_ROUTES, handlers, { method, segments }, { url, body, now }) ??
        failWith(NOT_FOUND_ERROR)
      );
    },
  };
}
