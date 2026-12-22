import { isMatching, match, P } from 'ts-pattern';

import { sessionIdSchema, type SessionId } from 'domains/agent/ids';
import type { AgentName, UsageLimitKind } from 'domains/agent/types';
import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { checkMeetsChainCondition } from 'domains/routine/chain';
import { createRunId } from 'domains/run/run-id';
import { toChainedRunLinks } from 'domains/run/run-key';
import { compareRunsByNewest } from 'domains/run/runs-page';
import type {
  RunKey,
  RunRecord,
  RunStatus,
  RunTrigger,
  RunWorktree,
  TokenCounts,
  UsageLimitWaitAction,
} from 'domains/run/types';
import { RETRY_DELAY_MINUTES } from 'domains/run/constants';
import { getWorktreeBranch } from 'domains/run/worktree';
import { transcriptItemSchema } from 'domains/transcript/schemas';
import type { Skip, SkipReason } from 'domains/scheduler/types';
import type {
  MessageTiming,
  RetryItem,
  RunRetry,
  Transcript,
  TranscriptItem,
  UsageLimitItem,
  UsageLimitOutcome,
  UsageLimitWait,
} from 'domains/transcript/types';
import { cronRunsBetween } from 'utils/cron';
import { DAY_MS, MINUTE_MS } from 'utils/date-time';

import { STATE_DIR } from './constants';
import { createRandom, randomInt, randomUuid, type Random } from './random';
import { check } from './sample/steps';
import type {
  DemoDecision,
  DemoOutcome,
  DemoPin,
  DemoRoutine,
  DemoStartedRun,
} from './sample/types';

// Twice the longest period of the Insights page, so it has the days before to compare with.
const HISTORY_DAYS = 60;
const MAX_SKIPS = 50;
// Short enough to watch a run started with Run now finish.
const RUN_NOW_MINUTES = 0.5;
// A chained routine starts at the first tick after the run before it ends.
const CHAIN_DELAY_SECONDS = { min: 5, max: 30 };
const REPLY_MS = 4000;
const REPLY_TEXT =
  'This is the demo, so no agent runs here. On your machine, Kombinat resumes the session of this run with your message, and the reply streams into this transcript as the agent works.';
// The agent's next step, which a message sent while it works waits for.
const READ_MS = 2500;
const ANSWER_MS = 1500;
const ANSWER_TEXT =
  'This is the demo, so no agent runs here. On your machine, Claude reads your message at its next step and changes course without stopping the run.';

interface DemoRun {
  routine: DemoRoutine;
  outcome: DemoOutcome;
  id: RunId;
  trigger: RunTrigger;
  scheduledFor: Date | null;
  startedAt: Date;
  pid: number;
  sessionId: SessionId;
  decision?: DemoDecision;
  after: DemoRun | null;
  startedAfter: RunKey | null;
  flowRun: RunKey | null;
}

interface DemoMessage {
  text: string;
  sentAt: Date;
  timing: MessageTiming;
  // Allow and continue sends the message that allows what the run was blocked from.
  isAllowing: boolean;
  answer: string;
}

interface DemoWaitAction {
  action: UsageLimitWaitAction;
  at: Date;
}

interface UsageLimitStop {
  kind: 'usage-limit';
  limit: UsageLimitKind;
}

interface RetryStop {
  kind: 'retry';
  error: string;
}

// A usage limit or an error that stops the run for a while, until it continues its session.
interface DemoPause {
  stop: UsageLimitStop | RetryStop;
  afterStep: number;
  stoppedAt: Date;
  continuesAt: Date;
  // When the wait ends: at its time, or earlier with Continue now, Retry now or a stop.
  endedAt: Date;
  outcome: UsageLimitOutcome;
}

interface ScheduledEvents {
  runs: DemoRun[];
  skips: Skip[];
}

export interface DemoRunDecision {
  run: RunKey;
  decision: DemoDecision;
  decidedAt: Date;
}

export interface DemoHistory {
  listRuns(now: Date): RunRecord[];
  listSkips(routine: DemoRoutine, now: Date): Skip[];
  getTranscript(routine: RoutineName, id: RunId, now: Date): Transcript | null;
  // A one-time run passes the time it was scheduled for.
  startRun(routine: DemoRoutine, now: Date, scheduledFor?: Date): RunId;
  startApprovedRun(routine: DemoRoutine, reviewedRun: RunKey, now: Date): RunId;
  listDecisions(now: Date): DemoRunDecision[];
  sendMessage(
    routine: RoutineName,
    id: RunId,
    text: string,
    timing: MessageTiming,
    now: Date,
  ): void;
  allowBlockedActions(routine: RoutineName, id: RunId, text: string, now: Date): void;
  askForChanges(routine: RoutineName, id: RunId, text: string, now: Date): void;
  sendWaitAction(routine: RoutineName, id: RunId, action: UsageLimitWaitAction, now: Date): void;
  removeWorktree(routine: RoutineName, id: RunId): void;
  // A routine added from a template runs from the time it was added.
  addRoutine(routine: DemoRoutine, now: Date): void;
}

function fail(message: string): never {
  throw new Error(message);
}

function pickOutcome(routine: DemoRoutine, random: Random): DemoOutcome {
  const total = routine.outcomes.reduce((sum, outcome) => sum + outcome.weight, 0);
  let left = random() * total;
  const picked = routine.outcomes.find(outcome => {
    left -= outcome.weight;
    return left < 0;
  });
  return picked ?? routine.outcomes[0] ?? fail(`${routine.name} has no outcomes`);
}

function findOutcome(routine: DemoRoutine, id: string): DemoOutcome {
  return (
    routine.outcomes.find(outcome => outcome.id === id) ??
    fail(`${routine.name} has no outcome ${id}`)
  );
}

function pickChainedOutcome(
  routine: DemoRoutine,
  before: DemoOutcome,
  random: Random,
): DemoOutcome {
  const id =
    (routine.approval === true ? before.approvedOutcome : undefined) ?? routine.chainedOutcome;
  return id === undefined ? pickOutcome(routine, random) : findOutcome(routine, id);
}

function createRun(
  routine: DemoRoutine,
  outcome: DemoOutcome,
  trigger: RunTrigger,
  scheduledFor: Date | null,
  startedAt: Date,
  random: Random,
  checkIsTaken: (id: RunId) => boolean = () => false,
): DemoRun {
  return {
    routine,
    outcome,
    id: createRunId(startedAt, checkIsTaken, random),
    trigger,
    scheduledFor,
    startedAt,
    pid: randomInt(random, 20_000, 89_999),
    sessionId: sessionIdSchema.parse(randomUuid(random)),
    after: null,
    startedAfter: null,
    flowRun: null,
  };
}

function withRunLinks(runs: DemoRun[], unique: DemoRun[]): DemoRun[] {
  const uniqueRuns = new Map(runs.map((run, index) => [run, unique[index] ?? run]));
  const toLinkedRun = (run: DemoRun): Pick<RunRecord, 'routine' | 'id' | 'flowRun'> => ({
    routine: run.routine.name,
    id: (uniqueRuns.get(run) ?? run).id,
    flowRun: run.after === null ? null : toChainedRunLinks(toLinkedRun(run.after)).flowRun,
  });
  return unique.map((run, index) => {
    const { after } = runs[index] ?? run;
    return after === null ? run : { ...run, ...toChainedRunLinks(toLinkedRun(after)) };
  });
}

function withUniqueIds(runs: DemoRun[]): DemoRun[] {
  const taken = new Set<string>();
  const unique = new Map<DemoRun, DemoRun>();
  const oldestFirst = [...runs].sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());
  for (const run of oldestFirst) {
    const toKey = (id: RunId) => `${run.routine.name}/${id}`;
    const checkIsTaken = (id: RunId) => taken.has(toKey(id));
    const id = checkIsTaken(run.id)
      ? createRunId(run.startedAt, checkIsTaken, createRandom(toKey(run.id)))
      : run.id;
    taken.add(toKey(id));
    unique.set(run, id === run.id ? run : { ...run, id });
  }
  return runs.map(run => unique.get(run) ?? run);
}

function getDurationMs(run: DemoRun): number {
  return Math.round(run.outcome.minutes * MINUTE_MS);
}

function getPause(run: DemoRun, waitAction: DemoWaitAction | undefined): DemoPause | null {
  const { usageLimit, retry, steps } = run.outcome;
  const planned =
    usageLimit === undefined
      ? retry === undefined
        ? null
        : {
            stop: { kind: 'retry' as const, error: retry.error },
            afterStep: retry.afterStep,
            waitMinutes: RETRY_DELAY_MINUTES,
          }
      : {
          stop: { kind: 'usage-limit' as const, limit: usageLimit.limit },
          afterStep: usageLimit.afterStep,
          waitMinutes: usageLimit.waitMinutes,
        };
  if (planned === null) return null;
  const workMs = (getDurationMs(run) * planned.afterStep) / steps.length;
  const stoppedAt = new Date(run.startedAt.getTime() + workMs);
  const continuesAt = new Date(stoppedAt.getTime() + planned.waitMinutes * MINUTE_MS);
  const isEarly =
    waitAction !== undefined && waitAction.at >= stoppedAt && waitAction.at < continuesAt;
  return {
    stop: planned.stop,
    afterStep: planned.afterStep,
    stoppedAt,
    continuesAt,
    endedAt: isEarly ? waitAction.at : continuesAt,
    outcome: isEarly && isMatching({ action: 'stop' }, waitAction) ? 'stopped' : 'continued',
  };
}

function getEndTime(run: DemoRun, pause: DemoPause | null): number {
  if (pause === null) return run.startedAt.getTime() + getDurationMs(run);
  if (isMatching({ outcome: 'stopped' }, pause)) return pause.endedAt.getTime();
  const workedBeforeMs = pause.stoppedAt.getTime() - run.startedAt.getTime();
  return pause.endedAt.getTime() + getDurationMs(run) - workedBeforeMs;
}

function checkIsRunning(run: DemoRun, pause: DemoPause | null, now: Date): boolean {
  return getEndTime(run, pause) > now.getTime();
}

function checkIsWaiting(pause: DemoPause, now: Date): boolean {
  return now >= pause.stoppedAt && now < pause.endedAt;
}

function getStatus(run: DemoRun, pause: DemoPause | null, now: Date): RunStatus {
  if (pause !== null && checkIsWaiting(pause, now)) {
    return isMatching({ stop: { kind: 'retry' } }, pause) ? 'retrying' : 'waiting';
  }
  if (checkIsRunning(run, pause, now)) return 'running';
  return isMatching({ outcome: 'stopped' }, pause) ? 'failed' : run.outcome.status;
}

function getExitCode(outcome: DemoOutcome): number | null {
  return match(outcome.status)
    .with('succeeded', () => 0)
    .with('failed', () => (outcome.exitCode === undefined ? 1 : outcome.exitCode))
    .with('timed_out', 'aborted', () => null)
    .exhaustive();
}

function getResumeCommand(agent: AgentName, sessionId: SessionId): string | null {
  return match(agent)
    .with('claude', () => `claude --resume ${sessionId}`)
    .with('codex', () => `codex resume ${sessionId}`)
    .with('command', () => null)
    .exhaustive();
}

// About what a Claude Code session reads from its cache each minute, so a long run uses millions.
const TOKENS_PER_MINUTE = 78_000;

function getTokens(run: DemoRun): TokenCounts | null {
  const { routine, outcome } = run;
  if (outcome.numTurns === undefined) return null;
  const random = createRandom(`${routine.name}:${run.id}:tokens`);
  const total = outcome.minutes * TOKENS_PER_MINUTE * (0.8 + random() * 0.4);
  return match(routine.agent)
    .with('claude', (): TokenCounts => ({
      input: Math.round(total * 0.0035),
      output: Math.round(total * 0.0073),
      cacheWrite: Math.round(total * 0.031),
      cacheRead: Math.round(total * 0.9582),
    }))
    .with('codex', (): TokenCounts => ({
      input: Math.round(total * 0.1),
      output: Math.round(total * 0.02),
      cacheWrite: 0,
      cacheRead: Math.round(total * 0.88),
    }))
    .with('command', () => null)
    .exhaustive();
}

const BASE_COMMIT = '3f9c2a17e0b84d6c5a1e7f2b9d0c4e8a6b3f1d27';

function getWorktreePath({ routine, id }: DemoRun): string {
  return `${STATE_DIR}/worktrees/${routine.name}/${id}`;
}

function buildSteps(run: DemoRun): TranscriptItem[] {
  const items = run.outcome.steps.map((step, index) => step(String(index)));
  if (run.routine.worktree !== true) return items;
  // The agent of a worktree run works in its worktree, so its paths point there.
  return items.map(item =>
    transcriptItemSchema.parse(
      JSON.parse(JSON.stringify(item).replaceAll(run.routine.cwd, getWorktreePath(run))),
    ),
  );
}

function getWorktree(run: DemoRun, hasEnded: boolean, isRemoved: boolean): RunWorktree {
  const { routine, outcome } = run;
  const files = outcome.changedFiles ?? [];
  const path = getWorktreePath(run);
  return {
    branch: getWorktreeBranch(routine.name, run.id),
    path,
    cwd: path,
    checkout: routine.cwd,
    base: 'origin/main',
    baseCommit: BASE_COMMIT,
    changes: hasEnded
      ? {
          files,
          fileCount: files.length,
          added: files.reduce((sum, file) => sum + (file.added ?? 0), 0),
          removed: files.reduce((sum, file) => sum + (file.removed ?? 0), 0),
          commits: files.length === 0 ? 0 : 1,
          uncommitted: 0,
        }
      : null,
    state: match({ hasEnded, isRemoved, hasChanges: files.length > 0 })
      .with({ hasEnded: true, hasChanges: false }, () => 'discarded' as const)
      .with({ isRemoved: true }, () => 'removed' as const)
      .otherwise(() => 'present' as const),
  };
}

// A message sent while the run waits is read once it continues.
function getReadAt(message: DemoMessage, pause: DemoPause | null): number {
  const readAt = message.sentAt.getTime() + READ_MS;
  const isInPause =
    pause !== null && readAt >= pause.stoppedAt.getTime() && readAt < pause.endedAt.getTime();
  return isInPause ? pause.endedAt.getTime() + READ_MS : readAt;
}

function checkIsReadWhileWorking(
  run: DemoRun,
  pause: DemoPause | null,
  message: DemoMessage,
): boolean {
  return (
    isMatching({ timing: 'while_working' }, message) &&
    getReadAt(message, pause) < getEndTime(run, pause)
  );
}

// As on your machine, the messages the agent did not read while it worked continue its session
// together once the run ends.
function toReplies(run: DemoRun, pause: DemoPause | null, messages: DemoMessage[]): DemoMessage[] {
  const endTime = getEndTime(run, pause);
  const queued = messages.filter(
    message => message.sentAt.getTime() < endTime && !checkIsReadWhileWorking(run, pause, message),
  );
  const later = messages.filter(message => message.sentAt.getTime() >= endTime);
  if (queued.length === 0) return later;
  const merged: DemoMessage = {
    text: queued.map(message => message.text).join('\n\n'),
    sentAt: new Date(endTime),
    timing: 'after_run',
    isAllowing: false,
    answer: queued.at(-1)?.answer ?? REPLY_TEXT,
  };
  return [merged, ...later];
}

function checkIsReplying(messages: DemoMessage[], now: Date): boolean {
  const last = messages.at(-1);
  return last !== undefined && last.sentAt.getTime() + REPLY_MS > now.getTime();
}

// As on the daemon, the run keeps its blocked actions until the reply that allows them ends.
function checkIsAllowed(message: DemoMessage, now: Date): boolean {
  return message.isAllowing && message.sentAt.getTime() + REPLY_MS <= now.getTime();
}

interface DemoRunState {
  isRunning: boolean;
  isStopped: boolean;
  isFinished: boolean;
  hasSession: boolean;
  hasResult: boolean;
}

function getRunState(run: DemoRun, pause: DemoPause | null, now: Date): DemoRunState {
  const { routine, outcome } = run;
  const isRunning = checkIsRunning(run, pause, now);
  const isStopped = !isRunning && isMatching({ outcome: 'stopped' }, pause);
  const hasSession =
    !isMatching({ agent: 'command' }, routine) &&
    buildSteps(run).some(isMatching({ kind: 'init' }));
  const hasResult =
    !isRunning &&
    !isStopped &&
    isMatching({ agent: 'claude' }, routine) &&
    outcome.numTurns !== undefined;
  const isFinished = !isRunning && !isStopped;
  return { isRunning, isStopped, isFinished, hasSession, hasResult };
}

function getEndFields(
  run: DemoRun,
  pause: DemoPause | null,
  { isRunning, isStopped }: DemoRunState,
): Pick<RunRecord, 'endedAt' | 'exitCode'> {
  return {
    endedAt: isRunning ? null : new Date(getEndTime(run, pause)).toISOString(),
    exitCode: isStopped ? 1 : isRunning ? null : getExitCode(run.outcome),
  };
}

function getSessionFields(
  run: DemoRun,
  hasSession: boolean,
): Pick<RunRecord, 'sessionId' | 'resumeCommand' | 'model'> {
  const sessionId = hasSession ? run.sessionId : null;
  return {
    sessionId,
    resumeCommand: sessionId === null ? null : getResumeCommand(run.routine.agent, sessionId),
    model: hasSession ? (run.outcome.model ?? run.routine.runModel) : null,
  };
}

function getFinishedFields(
  run: DemoRun,
  isFinished: boolean,
): Pick<RunRecord, 'costUsd' | 'numTurns' | 'resultText' | 'tokens'> {
  const { outcome } = run;
  return {
    costUsd: isFinished ? (outcome.costUsd ?? null) : null,
    numTurns: isFinished ? (outcome.numTurns ?? null) : null,
    resultText: isFinished ? (outcome.resultText ?? null) : null,
    tokens: isFinished ? getTokens(run) : null,
  };
}

function getRunError(run: DemoRun, pause: DemoPause | null, isRunning: boolean): string | null {
  if (!isRunning && isMatching({ outcome: 'stopped' }, pause)) {
    return match(pause.stop)
      .with({ kind: 'retry' }, ({ error }) => error)
      .otherwise(() => "You've hit your session limit");
  }
  return isRunning ? null : (run.outcome.error ?? null);
}

function getBlockedActions(
  run: DemoRun,
  replies: DemoMessage[],
  now: Date,
  isFinished: boolean,
): RunRecord['blockedActions'] {
  return isFinished && !replies.some(message => checkIsAllowed(message, now))
    ? (run.outcome.blockedActions ?? [])
    : [];
}

function toRunRecord(
  run: DemoRun,
  now: Date,
  messages: DemoMessage[],
  pause: DemoPause | null,
  isWorktreeRemoved = false,
): RunRecord {
  const { routine } = run;
  const replies = toReplies(run, pause, messages).filter(message => message.sentAt <= now);
  const durationMs = getDurationMs(run);
  const state = getRunState(run, pause, now);
  const { endedAt, exitCode } = getEndFields(run, pause, state);
  const { sessionId, resumeCommand, model } = getSessionFields(run, state.hasSession);
  const { costUsd, numTurns, resultText, tokens } = getFinishedFields(run, state.isFinished);
  return {
    id: run.id,
    routine: routine.name,
    agent: routine.agent,
    account: null,
    trigger: run.trigger,
    scheduledFor: run.scheduledFor?.toISOString() ?? null,
    startedAt: run.startedAt.toISOString(),
    endedAt,
    status: getStatus(run, pause, now),
    pid: run.pid,
    runnerPid: null,
    exitCode,
    sessionId,
    resumeCommand,
    model,
    costUsd,
    numTurns,
    durationMs: state.hasResult ? durationMs : null,
    resultText,
    error: getRunError(run, pause, state.isRunning),
    logFile: `${STATE_DIR}/runs/${routine.name}/${run.id}.jsonl`,
    replyPid: checkIsReplying(replies, now) ? run.pid + 1 : null,
    conversation: null,
    usageLimit: getUsageLimit(pause, now),
    retry: getRetry(run, pause, now),
    tokens,
    blockedActions: getBlockedActions(run, replies, now, state.isFinished),
    memorySentAt: null,
    worktree:
      routine.worktree === true ? getWorktree(run, !state.isRunning, isWorktreeRemoved) : null,
    metrics: null,
    startedAfter: run.startedAfter,
    flowRun: run.flowRun,
  };
}

function getUsageLimit(pause: DemoPause | null, now: Date): UsageLimitWait | null {
  if (pause === null || !checkIsWaiting(pause, now)) return null;
  return match(pause.stop)
    .with({ kind: 'usage-limit' }, ({ limit }) => ({
      limit,
      stoppedAt: pause.stoppedAt.toISOString(),
      continuesAt: pause.continuesAt.toISOString(),
    }))
    .otherwise(() => null);
}

// Set once the first attempt stops, and kept while the second runs, unless the user stopped retrying.
function getRetry(run: DemoRun, pause: DemoPause | null, now: Date): RunRetry | null {
  if (pause === null || now < pause.stoppedAt) return null;
  const hasStopped = isMatching({ outcome: 'stopped' }, pause) && now >= pause.endedAt;
  return match(pause.stop)
    .with({ kind: 'retry' }, ({ error }): RunRetry | null =>
      hasStopped
        ? null
        : {
            attempt: 2,
            attempts: (run.routine.retries ?? 0) + 1,
            error,
            stoppedAt: pause.stoppedAt.toISOString(),
            continuesAt: pause.continuesAt.toISOString(),
            continuesSession: true,
          },
    )
    .otherwise(() => null);
}

function getResultItems(record: RunRecord): TranscriptItem[] {
  if (record.numTurns === null) return [];
  return match(record.agent)
    .with('claude', (): TranscriptItem[] => [
      {
        kind: 'result',
        key: 'result',
        text: record.resultText ?? '',
        isError: !isMatching({ status: 'succeeded' }, record),
        costUsd: record.costUsd,
        numTurns: record.numTurns,
        durationMs: record.durationMs,
      },
    ])
    .with('codex', (): TranscriptItem[] => [
      {
        kind: 'result',
        key: 'result',
        text: record.error ?? '',
        isError: record.error !== null,
        costUsd: null,
        numTurns: record.numTurns,
        durationMs: null,
      },
    ])
    .with('command', () => [])
    .exhaustive();
}

function getWorkedMs(run: DemoRun, pause: DemoPause | null, now: Date): number {
  const elapsedMs = now.getTime() - run.startedAt.getTime();
  if (pause === null || now <= pause.stoppedAt) return elapsedMs;
  const workedBeforeMs = pause.stoppedAt.getTime() - run.startedAt.getTime();
  return workedBeforeMs + Math.max(0, now.getTime() - pause.endedAt.getTime());
}

function toPauseItem(run: DemoRun, pause: DemoPause, now: Date): UsageLimitItem | RetryItem {
  const stoppedAt = pause.stoppedAt.toISOString();
  const continuesAt = pause.continuesAt.toISOString();
  const endedAt = now >= pause.endedAt ? pause.endedAt.toISOString() : null;
  return match(pause.stop)
    .with({ kind: 'usage-limit' }, ({ limit }): UsageLimitItem => ({
      kind: 'usage-limit',
      key: 'usage-limit-0',
      limit,
      stoppedAt,
      continuesAt,
      end: endedAt === null ? null : { at: endedAt, outcome: pause.outcome },
    }))
    .with({ kind: 'retry' }, ({ error }): RetryItem => ({
      kind: 'retry',
      key: 'retry-0',
      attempt: 2,
      attempts: (run.routine.retries ?? 0) + 1,
      error,
      stoppedAt,
      continuesAt,
      continuesSession: true,
      end:
        endedAt === null
          ? null
          : {
              at: endedAt,
              outcome: isMatching('stopped', pause.outcome) ? 'stopped' : 'retried',
            },
    }))
    .exhaustive();
}

function withPause(
  run: DemoRun,
  items: TranscriptItem[],
  pause: DemoPause | null,
  now: Date,
): TranscriptItem[] {
  if (pause === null || now < pause.stoppedAt) return items;
  return [
    ...items.slice(0, pause.afterStep),
    toPauseItem(run, pause, now),
    ...(isMatching({ outcome: 'stopped' }, pause) ? [] : items.slice(pause.afterStep)),
  ];
}

// A running run shows the steps it has reached so far, with the last tool call still pending.
function getRunningItems(run: DemoRun, pause: DemoPause | null, now: Date): TranscriptItem[] {
  const steps = buildSteps(run);
  const isWaiting = pause !== null && checkIsWaiting(pause, now);
  const progress = getWorkedMs(run, pause, now) / getDurationMs(run);
  const reached = isWaiting
    ? steps.slice(0, pause.afterStep)
    : steps.slice(0, Math.max(1, Math.ceil(progress * steps.length)));
  const last = reached.at(-1);
  const items =
    isWaiting || last === undefined || !isMatching({ kind: 'tool' }, last)
      ? reached
      : [...reached.slice(0, -1), { ...last, result: null }];
  return withPause(run, items, pause, now);
}

// A reply shows its text halfway through and its result once it is done.
function getReplyItems(messages: DemoMessage[], now: Date): TranscriptItem[] {
  return messages.flatMap(({ text, sentAt, answer }, index): TranscriptItem[] => {
    const key = `reply-${index}`;
    const elapsedMs = now.getTime() - sentAt.getTime();
    const message: TranscriptItem = {
      kind: 'message',
      key,
      text,
      source: 'dashboard',
      timing: 'after_run',
      isQueued: false,
    };
    if (elapsedMs < REPLY_MS / 2) return [message];
    const reply: TranscriptItem = {
      kind: 'text',
      key: `${key}-text`,
      text: answer,
      isSubagent: false,
    };
    if (elapsedMs < REPLY_MS) return [message, reply];
    return [
      message,
      reply,
      {
        kind: 'result',
        key: `${key}-result`,
        text: answer,
        isError: false,
        costUsd: null,
        numTurns: 1,
        durationMs: REPLY_MS,
      },
    ];
  });
}

function countReachedSteps(run: DemoRun, pause: DemoPause | null, at: Date): number {
  const stepCount = buildSteps(run).length;
  const progress = getWorkedMs(run, pause, at) / getDurationMs(run);
  return Math.min(stepCount, Math.max(1, Math.ceil(progress * stepCount)));
}

function toMessageItem(message: DemoMessage, key: string, isQueued: boolean): TranscriptItem {
  return {
    kind: 'message',
    key,
    text: message.text,
    source: 'dashboard',
    timing: message.timing,
    isQueued,
  };
}

// Each message the agent read while it worked comes after the step it had reached then, with its
// answer. The ones it has not read yet wait at the end while the run is active.
function withMessagesWhileWorking(
  run: DemoRun,
  pause: DemoPause | null,
  items: TranscriptItem[],
  messages: DemoMessage[],
  now: Date,
): TranscriptItem[] {
  const sent = messages.filter(message => message.sentAt <= now);
  const read = sent.filter(
    message =>
      checkIsReadWhileWorking(run, pause, message) && getReadAt(message, pause) <= now.getTime(),
  );
  const inserts = new Map<number, TranscriptItem[]>();
  read.forEach((message, index) => {
    const readAt = getReadAt(message, pause);
    const afterStep = countReachedSteps(run, pause, new Date(readAt));
    const answer: TranscriptItem[] =
      readAt + ANSWER_MS <= now.getTime()
        ? [{ kind: 'text', key: `steer-${index}-text`, text: ANSWER_TEXT, isSubagent: false }]
        : [];
    const placed = inserts.get(afterStep) ?? [];
    inserts.set(afterStep, [...placed, toMessageItem(message, `steer-${index}`, false), ...answer]);
  });
  let stepCount = 0;
  const withRead = items.flatMap(item => {
    if (isMatching({ kind: P.union('usage-limit', 'retry', 'result', 'message') }, item)) {
      return [item];
    }
    stepCount += 1;
    return [item, ...(inserts.get(stepCount) ?? [])];
  });
  const queued = checkIsRunning(run, pause, now)
    ? sent
        .filter(message => !read.includes(message))
        .map((message, index) => toMessageItem(message, `queued-${index}`, true))
    : [];
  return [...withRead, ...queued];
}

function buildTranscript(
  run: DemoRun,
  now: Date,
  messages: DemoMessage[],
  pause: DemoPause | null,
): Transcript {
  const record = toRunRecord(run, now, messages, pause);
  const replies = toReplies(run, pause, messages).filter(message => message.sentAt <= now);
  const runItems = checkIsRunning(run, pause, now)
    ? getRunningItems(run, pause, now)
    : [...withPause(run, buildSteps(run), pause, now), ...getResultItems(record)];
  const items = [
    ...withMessagesWhileWorking(run, pause, runItems, messages, now),
    ...getReplyItems(replies, now),
  ];
  const toolResults = items.filter(isMatching({ kind: 'tool', result: P.nonNullable }));
  return { eventCount: items.length + toolResults.length, items };
}

function getPinsBySlot(routine: DemoRoutine, slots: Date[]): Map<number, DemoPin> {
  return new Map(
    (routine.pins ?? []).flatMap((pin): Array<[number, DemoPin]> => {
      const slot = slots.at(-1 - pin.slotsAgo);
      return slot === undefined ? [] : [[slot.getTime(), pin]];
    }),
  );
}

function toSkip(
  slot: Date,
  reason: SkipReason,
  random: Random,
  checkOutput: string | null = null,
): Skip {
  return {
    at: new Date(slot.getTime() + randomInt(random, 1, 29) * 1000).toISOString(),
    scheduledFor: slot.toISOString(),
    reason,
    checkOutput,
  };
}

// A scheduled run starts with the routine's check, which runs before the agent.
function withCheck(routine: DemoRoutine, outcome: DemoOutcome): DemoOutcome {
  if (routine.check === undefined || outcome.checkOutput === undefined) return outcome;
  return {
    ...outcome,
    steps: [check(routine.check.command, 0, outcome.checkOutput), ...outcome.steps],
  };
}

interface ScheduledStart {
  trigger: RunTrigger;
  startedAt: Date;
}

function getScheduledStart(slot: Date, pin: DemoPin | undefined, random: Random): ScheduledStart {
  const delayMs =
    pin?.lateMinutes === undefined ? randomInt(random, 2, 20) * 1000 : pin.lateMinutes * MINUTE_MS;
  const trigger = pin?.lateMinutes === undefined ? 'schedule' : 'catch_up';
  return { trigger, startedAt: new Date(slot.getTime() + delayMs) };
}

function addScheduledRun(
  events: ScheduledEvents,
  routine: DemoRoutine,
  slot: Date,
  pin: DemoPin | undefined,
  random: Random,
): void {
  const outcome =
    pin?.outcome === undefined ? pickOutcome(routine, random) : findOutcome(routine, pin.outcome);
  if (outcome.id === routine.check?.skipsOutcome) {
    events.skips.push(toSkip(slot, 'nothing_to_do', random, routine.check.skipOutput));
    return;
  }
  const { trigger, startedAt } = getScheduledStart(slot, pin, random);
  const run = createRun(routine, withCheck(routine, outcome), trigger, slot, startedAt, random);
  events.runs.push(pin?.decision === undefined ? run : { ...run, decision: pin.decision });
}

function addPinnedSkip(
  events: ScheduledEvents,
  routine: DemoRoutine,
  slot: Date,
  skip: SkipReason,
  random: Random,
): void {
  events.skips.push(toSkip(slot, skip, random));
  if (isMatching('already_running', skip)) {
    const startedAt = new Date(slot.getTime() - 5 * MINUTE_MS);
    events.runs.push(
      createRun(routine, pickOutcome(routine, random), 'manual', null, startedAt, random),
    );
  }
}

function buildScheduledEvents(
  routine: DemoRoutine,
  slots: Date[],
  pins: Map<number, DemoPin>,
  disabledAt: Date | null,
): ScheduledEvents {
  const events: ScheduledEvents = { runs: [], skips: [] };
  for (const slot of slots) {
    const random = createRandom(`${routine.name}:${slot.toISOString()}`);
    const pin = pins.get(slot.getTime());
    if (disabledAt !== null && slot >= disabledAt) {
      events.skips.push(toSkip(slot, 'disabled', random));
    } else if (pin?.skip === undefined) {
      addScheduledRun(events, routine, slot, pin, random);
    } else {
      addPinnedSkip(events, routine, slot, pin.skip, random);
    }
  }
  return events;
}

export function createDemoHistory(initialRoutines: DemoRoutine[], loadedAt: Date): DemoHistory {
  const routines = [...initialRoutines];
  const addedAt = new Map<RoutineName, Date>();
  const historyStart = new Date(loadedAt.getTime() - HISTORY_DAYS * DAY_MS);
  const toStartedRuns = (
    routine: DemoRoutine,
    trigger: RunTrigger,
    started: DemoStartedRun[] = [],
  ): DemoRun[] =>
    started.map(({ minutesAgo, outcome }) => {
      const startedAt = new Date(loadedAt.getTime() - minutesAgo * MINUTE_MS);
      const random = createRandom(`${routine.name}:${trigger}:${startedAt.toISOString()}`);
      return createRun(routine, findOutcome(routine, outcome), trigger, null, startedAt, random);
    });
  const startedRuns: DemoRun[] = routines.flatMap(routine => [
    ...toStartedRuns(routine, 'manual', routine.manualRuns),
    ...toStartedRuns(routine, 'webhook', routine.webhookRuns),
  ]);
  const messages = new Map<string, DemoMessage[]>();
  const getMessages = (routine: RoutineName, id: RunId) => messages.get(`${routine}/${id}`) ?? [];
  const waitActions = new Map<string, DemoWaitAction>();
  const findPause = (run: DemoRun) =>
    getPause(run, waitActions.get(`${run.routine.name}/${run.id}`));
  const removedWorktrees = new Set<string>();
  const getDisabledAt = (routine: DemoRoutine) =>
    routine.disabledDaysAgo === undefined
      ? null
      : new Date(loadedAt.getTime() - routine.disabledDaysAgo * DAY_MS);
  const eventsBeforeLoad = new Map(
    routines.map(routine => {
      const slots =
        routine.schedule === null ? [] : cronRunsBetween(routine.schedule, historyStart, loadedAt);
      const pins = getPinsBySlot(routine, slots);
      return [routine.name, buildScheduledEvents(routine, slots, pins, getDisabledAt(routine))];
    }),
  );

  // Times after the page loaded become runs too, so a tab left open keeps a live history.
  function getScheduledEvents(routine: DemoRoutine, now: Date): ScheduledEvents {
    const before = eventsBeforeLoad.get(routine.name);
    const from = addedAt.get(routine.name) ?? loadedAt;
    const slots =
      routine.schedule === null || now <= from ? [] : cronRunsBetween(routine.schedule, from, now);
    const after = buildScheduledEvents(routine, slots, new Map(), getDisabledAt(routine));
    return {
      runs: [...(before?.runs ?? []), ...after.runs].filter(run => run.startedAt <= now),
      skips: [...(before?.skips ?? []), ...after.skips].filter(skip => new Date(skip.at) <= now),
    };
  }

  function getDecidedAt(before: DemoRun, decision: DemoDecision): number {
    return getEndTime(before, findPause(before)) + decision.minutesAfter * MINUTE_MS;
  }

  function getChainReadyAt(routine: DemoRoutine, before: DemoRun): number | null {
    if (routine.approval !== true) return getEndTime(before, findPause(before));
    const { decision } = before;
    return decision !== undefined && isMatching({ decision: 'approve' }, decision)
      ? getDecidedAt(before, decision)
      : null;
  }

  function startAfter(routine: DemoRoutine, before: DemoRun, now: Date): DemoRun[] {
    const readyAt = getChainReadyAt(routine, before);
    const { status, resultText = null, blockedActions = [] } = before.outcome;
    const isMet = checkMeetsChainCondition(
      { status, resultText, blockedActions },
      routine.startsWhen ?? 'succeeds',
    );
    if (readyAt === null || readyAt > now.getTime() || !isMet) return [];
    const random = createRandom(`${routine.name}:chain:${before.routine.name}:${before.id}`);
    const delaySeconds = randomInt(random, CHAIN_DELAY_SECONDS.min, CHAIN_DELAY_SECONDS.max);
    const startedAt = new Date(readyAt + delaySeconds * 1000);
    if (startedAt > now) return [];
    const outcome = pickChainedOutcome(routine, before.outcome, random);
    return [{ ...createRun(routine, outcome, 'chain', null, startedAt, random), after: before }];
  }

  // Each pass starts the routines after the runs of the pass before, one step of the chains at a time.
  function listChainedRuns(runs: DemoRun[], now: Date): DemoRun[] {
    const chained: DemoRun[] = [];
    let added = runs;
    for (let step = 0; step < routines.length && added.length > 0; step++) {
      const previous = added;
      added = routines.flatMap(routine =>
        previous
          .filter(run => run.routine.name === routine.startsAfter)
          .flatMap(run => startAfter(routine, run, now)),
      );
      chained.push(...added);
    }
    return chained;
  }

  function listDemoRuns(now: Date): DemoRun[] {
    const runs = [
      ...routines.flatMap(routine => getScheduledEvents(routine, now).runs),
      ...startedRuns.filter(run => run.startedAt <= now),
    ];
    const all = [...runs, ...listChainedRuns(runs, now)];
    return withRunLinks(all, withUniqueIds(all));
  }

  function findDemoRun(routine: RoutineName, id: RunId, now: Date): DemoRun | undefined {
    return listDemoRuns(now).find(run => run.routine.name === routine && run.id === id);
  }

  function toDecisions(run: DemoRun, now: Date): DemoRunDecision[] {
    const { decision } = run;
    if (decision === undefined) return [];
    const decidedAt = getDecidedAt(run, decision);
    if (decidedAt > now.getTime()) return [];
    return [
      { run: { routine: run.routine.name, id: run.id }, decision, decidedAt: new Date(decidedAt) },
    ];
  }

  function addStartedRun(
    routine: DemoRoutine,
    now: Date,
    trigger: RunTrigger,
    scheduledFor: Date | null,
    after: DemoRun | null,
  ): RunId {
    // Runs of one start that begin together still get ids of their own.
    const random = createRandom(
      `${routine.name}:run-now:${now.toISOString()}:${startedRuns.length}`,
    );
    const picked =
      after === null
        ? pickOutcome(routine, random)
        : pickChainedOutcome(routine, after.outcome, random);
    const outcome = { ...picked, minutes: RUN_NOW_MINUTES };
    const taken = new Set(
      listDemoRuns(now)
        .filter(started => started.routine.name === routine.name)
        .map(started => started.id),
    );
    const run = {
      ...createRun(routine, outcome, trigger, scheduledFor, now, random, id => taken.has(id)),
      after,
    };
    startedRuns.push(run);
    return run.id;
  }

  function addMessage(routine: RoutineName, id: RunId, message: DemoMessage): void {
    // A reply brings the worktree back, as it does on your machine.
    removedWorktrees.delete(`${routine}/${id}`);
    messages.set(`${routine}/${id}`, [...getMessages(routine, id), message]);
  }

  return {
    listRuns: now =>
      listDemoRuns(now)
        .map(run =>
          toRunRecord(
            run,
            now,
            getMessages(run.routine.name, run.id),
            findPause(run),
            removedWorktrees.has(`${run.routine.name}/${run.id}`),
          ),
        )
        .sort(compareRunsByNewest),
    listSkips: (routine, now) => getScheduledEvents(routine, now).skips.slice(-MAX_SKIPS),
    getTranscript(routine, id, now) {
      const run = findDemoRun(routine, id, now);
      return run === undefined
        ? null
        : buildTranscript(run, now, getMessages(routine, id), findPause(run));
    },
    startRun(routine, now, scheduledFor) {
      const trigger = scheduledFor === undefined ? 'manual' : 'schedule';
      return addStartedRun(routine, now, trigger, scheduledFor ?? null, null);
    },
    startApprovedRun(routine, reviewedRun, now) {
      const before = findDemoRun(reviewedRun.routine, reviewedRun.id, now) ?? null;
      return addStartedRun(routine, now, 'chain', null, before);
    },
    listDecisions: now => listDemoRuns(now).flatMap(run => toDecisions(run, now)),
    sendMessage(routine, id, text, timing, now) {
      addMessage(routine, id, { text, sentAt: now, timing, isAllowing: false, answer: REPLY_TEXT });
    },
    allowBlockedActions(routine, id, text, now) {
      addMessage(routine, id, {
        text,
        sentAt: now,
        timing: 'after_run',
        isAllowing: true,
        answer: REPLY_TEXT,
      });
    },
    askForChanges(routine, id, text, now) {
      const answer = findDemoRun(routine, id, now)?.outcome.revisedResultText ?? REPLY_TEXT;
      addMessage(routine, id, {
        text,
        sentAt: now,
        timing: 'after_run',
        isAllowing: false,
        answer,
      });
    },
    sendWaitAction(routine, id, action, now) {
      waitActions.set(`${routine}/${id}`, { action, at: now });
    },
    removeWorktree(routine, id) {
      removedWorktrees.add(`${routine}/${id}`);
    },
    addRoutine(routine, now) {
      routines.push(routine);
      addedAt.set(routine.name, now);
    },
  };
}
