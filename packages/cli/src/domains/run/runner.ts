import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import readline from 'node:readline';

import { isMatching, match } from 'ts-pattern';

import type { AccountName } from 'domains/agent/ids';
import { getUsageLimitLabel } from 'domains/agent/plan-usage';
import { getAccountLabel, getAgentLabel } from 'domains/agent/utils';
import { mergeBlockedActions } from 'domains/run/blocked-actions';
import type { RunId } from 'domains/run/ids';
import { addTokenCounts, getTokenTotal } from 'domains/run/tokens';
import { formatRunKey, toFlowRunKey } from 'domains/run/run-key';
import type { RunKey, RunRecord, RunTrigger, RunWorktree, TokenCounts } from 'domains/run/types';
import type { RetryOutcome, UsageLimitOutcome } from 'domains/transcript/types';
import { getErrorMessage } from 'utils/error';
import { MINUTE_MS } from 'utils/date-time';
import { parseJson } from 'utils/json';

import { config } from '../../config';
import { checkIsBinaryFound } from '../agent/binary';
import { getAgent } from '../agent/registry';
import { writePlanUsage } from '../agent/storage';
import type { Agent, Invocation, OutputEvent, RunContext, UsageLimitStop } from '../agent/types';
import {
  appendMemory,
  appendMemoryReminder,
  checkHasMemoryChangedSince,
  keepMemoryUpdate,
  readMemory,
} from '../routine/memory';
import type { Routine } from '../routine/types';
import { appendLogEvent, readLastMessage, readRunEvents } from './event-log';
import { getHookError, HOOK_TIMEOUT_MS, runHook } from './hooks';
import { deleteQueuedMessages, listQueuedMessages, takeQueuedMessages } from './messages';
import { appendMetrics, pickMetrics, splitMetricsBlock } from './metrics';
import { appendPayload, takeCheckError, takePayload, takePrompt } from './payload';
import { getRunLogFile, getRunsDir, writeRunRecord } from './storage';
import {
  checkShouldRetry,
  getBudgetLeft,
  getTokenBudgetError,
  planRetry,
  RETRY_TEXT,
  spendTokens,
} from './retry';
import type { AttemptEnd } from './retry';
import { createUniqueRunId } from './unique-run-id';
import { planUsageLimitWait, waitForAction } from './usage-limit';
import { createWorktree, refreshWorktree, restoreWorktree, settleWorktree } from './worktree';

export interface RunOptions {
  trigger: RunTrigger;
  scheduledFor?: string | null;
  runId?: RunId | null;
  conversation?: string | null;
  startedAfter?: RunKey | null;
  flowRun?: RunKey | null;
}

const KILL_GRACE_MS = MINUTE_MS;
const STDERR_CHUNKS = 200;
const CONTINUE_TEXT = 'The usage limit has reset. Continue the task from where you stopped.';
const LOGIN_STATUS_TIMEOUT_MS = 30_000;
const MESSAGE_POLL_MS = 1000;

// Only a clear "signed out" stops the run. A check that hangs or can't start lets the agent report its own error.
function checkIsSignedIn(agent: Agent, account: AccountName): Promise<boolean> {
  const invocation = agent.buildLoginStatusInvocation(account);
  if (invocation === null) return Promise.resolve(true);
  return new Promise(resolve => {
    const child = spawn(invocation.command, invocation.args, {
      env: invocation.env,
      stdio: 'ignore',
      timeout: LOGIN_STATUS_TIMEOUT_MS,
    });
    child.on('error', () => resolve(true));
    child.on('close', code => resolve(code === null || code === 0));
  });
}

type StopReason = 'timeout' | 'tokens';

interface Stopper {
  stop: (reason: StopReason) => void;
  getReason: () => StopReason | null;
}

// Ctrl-C first so the agent can wrap up, SIGTERM if it is still around a minute later.
function createStopper(child: ChildProcess): Stopper {
  let stoppedFor: StopReason | null = null;
  return {
    stop: reason => {
      if (stoppedFor !== null) return;
      stoppedFor = reason;
      child.kill('SIGINT');
      setTimeout(() => child.kill('SIGTERM'), KILL_GRACE_MS).unref();
    },
    getReason: () => stoppedFor,
  };
}

// Both fall short: a result leaves out a call that was cut short, and a streamed call its last output.
function takeLargerCounts(
  reported: TokenCounts | null,
  streamed: TokenCounts | null,
): TokenCounts | null {
  if (reported === null || streamed === null) return reported ?? streamed;
  return {
    input: Math.max(reported.input, streamed.input),
    output: Math.max(reported.output, streamed.output),
    cacheWrite: Math.max(reported.cacheWrite, streamed.cacheWrite),
    cacheRead: Math.max(reported.cacheRead, streamed.cacheRead),
  };
}

function toEvent(agent: Agent, line: string): unknown {
  return match(agent.output)
    .with('jsonl', () => parseJson(line))
    .with('text', (): OutputEvent => ({ type: 'output', text: line }))
    .exhaustive();
}

function toLogLine(agent: Agent, line: string, event: unknown): string {
  return match(agent.output)
    .with('jsonl', () => line)
    .with('text', () => JSON.stringify(event))
    .exhaustive();
}

interface AgentInput {
  // A turn that failed, such as at a usage limit, gets no more messages: they wait for the next process.
  endTurn: (hasFailed: boolean) => void;
  stop: () => void;
}

// An agent that reads messages as it works gets each queued one at its next step. Once a turn ends with
// none queued, its input ends and it exits. Later messages wait for the run to end.
function startInput(
  agent: Agent,
  child: ChildProcess,
  prompt: string,
  record: RunRecord,
  log: fs.WriteStream,
): AgentInput {
  // A command that ignores the prompt can exit before it is written. Its exit code decides the run.
  child.stdin?.on('error', () => undefined);
  const { messageInput } = agent;
  if (messageInput === null || child.stdin === null) {
    child.stdin?.end(prompt);
    return { endTurn: () => undefined, stop: () => undefined };
  }
  const stdin = child.stdin;
  stdin.write(`${messageInput.toLine(prompt)}\n`);
  const deliver = (): number => {
    const messages = takeQueuedMessages(record, 'while_working');
    for (const { text, source, timing } of messages) {
      stdin.write(`${messageInput.toLine(text)}\n`);
      log.write(`${JSON.stringify({ type: 'message', text, source, timing })}\n`);
    }
    return messages.length;
  };
  deliver();
  const timer = setInterval(deliver, MESSAGE_POLL_MS);
  const stop = () => {
    clearInterval(timer);
    stdin.end();
  };
  return {
    endTurn: hasFailed => {
      if (hasFailed || deliver() === 0) stop();
    },
    stop,
  };
}

interface AgentRun {
  routine: Routine;
  agent: Agent;
  invocation: Invocation;
  record: RunRecord;
  hookTimeoutMs: number;
  timeoutMs: number;
  // What this process may use before it is stopped.
  tokensLeft: number | null;
  persist: (record: RunRecord) => void;
}

interface AgentExit extends AttemptEnd {
  usageLimitStop: UsageLimitStop | null;
  workedMs: number;
}

const exitWith = (outcome: Partial<RunRecord>, workedMs = 0): AgentExit => ({
  outcome,
  canRetry: true,
  usageLimitStop: null,
  workedMs,
});

// A missing folder or binary stays missing, so another attempt would fail the same way.
const failSetup = (error: string): AgentExit => ({
  ...exitWith({ status: 'failed', error }),
  canRetry: false,
});

// Runs the preflight, the before hook and the agent, and returns how the run ended.
async function runAgent({
  routine,
  agent,
  invocation,
  record,
  hookTimeoutMs,
  timeoutMs,
  tokensLeft,
  persist,
}: AgentRun): Promise<AgentExit> {
  if (!fs.existsSync(routine.cwd)) {
    return failSetup(`cwd does not exist: ${routine.cwd} (create it or change cwd in the routine)`);
  }
  if (!checkIsBinaryFound(invocation.command)) {
    const hint =
      agent.binaryEnv === null
        ? ''
        : ` (set ${agent.binaryEnv} to its path before kombinat serve or install)`;
    return failSetup(`${agent.name} binary not found at ${invocation.command}${hint}`);
  }
  if (routine.account !== null && !(await checkIsSignedIn(agent, routine.account))) {
    const flag = match(agent.name)
      .with('claude', () => '')
      .otherwise(name => ` --agent ${name}`);
    return failSetup(
      `The account ${getAccountLabel(routine.account)} is not signed in to ${getAgentLabel(agent.name)}. Run kombinat login ${getAccountLabel(routine.account)}${flag} in your routines folder, then run the routine again.`,
    );
  }
  if (routine.before !== null) {
    const result = await runHook({
      type: 'before_hook',
      command: routine.before,
      cwd: routine.cwd,
      env: invocation.env,
      input: '',
      timeoutMs: hookTimeoutMs,
      logFile: record.logFile,
    });
    const beforeError = getHookError('before hook', result, hookTimeoutMs);
    if (beforeError !== null) return exitWith({ status: 'failed', error: beforeError });
  }

  const logStart = fs.existsSync(record.logFile) ? fs.statSync(record.logFile).size : 0;
  const spawnedAt = Date.now();
  const child = spawn(invocation.command, invocation.args, {
    cwd: routine.cwd,
    env: invocation.env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  record.pid = child.pid ?? null;
  persist(record);
  const stopper = createStopper(child);
  const timeoutTimer = setTimeout(() => stopper.stop('timeout'), timeoutMs);
  const callTokens = new Map<string, TokenCounts>();
  let usedTokens = 0;

  const log = fs.createWriteStream(record.logFile, { flags: 'a' });
  // A process that reads messages as it works takes more turns, each reporting its own turns and time.
  let earlierTurns: Pick<RunRecord, 'numTurns' | 'durationMs'> = {
    numTurns: null,
    durationMs: null,
  };
  const input = startInput(agent, child, invocation.input, record, log);
  const stderrChunks: string[] = [];
  child.stderr.on('data', (chunk: Buffer) => {
    stderrChunks.push(String(chunk));
    if (stderrChunks.length > STDERR_CHUNKS) stderrChunks.shift();
  });

  readline.createInterface({ input: child.stdout }).on('line', line => {
    const event = toEvent(agent, line);
    log.write(`${toLogLine(agent, line, event)}\n`);
    if (event === undefined) return;
    const limits = agent.readPlanLimits(event);
    if (limits !== null) {
      writePlanUsage(agent.name, routine.account, {
        ...limits,
        updatedAt: new Date().toISOString(),
      });
    }
    const update = agent.readEvent(event, record);
    Object.assign(record, update);
    if (update.sessionId !== undefined && update.sessionId !== null) {
      record.resumeCommand = agent.getResumeCommand(update.sessionId, routine.account);
      persist(record);
    }
    if (agent.messageInput?.checkIsTurnEnd(event)) {
      record.numTurns = addSpend(earlierTurns.numTurns, record.numTurns);
      record.durationMs = addSpend(earlierTurns.durationMs, record.durationMs);
      earlierTurns = { numTurns: record.numTurns, durationMs: record.durationMs };
      input.endTurn(update.error !== undefined && update.error !== null);
    }
    const call = agent.readCallTokens(event);
    if (call === null) return;
    const reported = callTokens.get(call.id);
    callTokens.set(call.id, call.tokens);
    usedTokens += getTokenTotal(call.tokens) - (reported ? getTokenTotal(reported) : 0);
    if (tokensLeft !== null && usedTokens >= tokensLeft) stopper.stop('tokens');
  });

  const exitCode = await new Promise<number | null>(resolve => {
    child.on('close', code => resolve(code));
    child.on('error', error => {
      record.error = error.message;
      resolve(-1);
    });
  });
  clearTimeout(timeoutTimer);
  input.stop();
  await new Promise<void>(resolve => log.end(resolve));
  const workedMs = Date.now() - spawnedAt;
  record.tokens = takeLargerCounts(
    record.tokens,
    [...callTokens.values()].reduce<TokenCounts | null>(addTokenCounts, null),
  );
  const events = readRunEvents(record, logStart);
  // Each process reports its own: the run's first, each after a usage limit and each reply.
  record.blockedActions = mergeBlockedActions(
    record.blockedActions,
    agent.readBlockedActions(events),
  );

  const stopExit = match(stopper.getReason())
    .with('tokens', (): AgentExit | null =>
      routine.maxBudgetTokens === null
        ? null
        : {
            ...exitWith(
              { status: 'failed', exitCode, error: getTokenBudgetError(routine.maxBudgetTokens) },
              workedMs,
            ),
            canRetry: false,
          },
    )
    .with('timeout', () =>
      exitWith(
        { status: 'timed_out', exitCode, error: `Killed after ${routine.timeoutMinutes} minutes` },
        workedMs,
      ),
    )
    .with(null, () => null)
    .exhaustive();
  if (stopExit !== null) return stopExit;
  const usageLimitStop = agent.findUsageLimitStop(events);
  const canRetry = !agent.checkIsStoppedByBudget(events) && !agent.checkHasAgentGivenUp(events);
  if (exitCode !== 0) {
    const stderr = stderrChunks.join('').trim().slice(-2000);
    return {
      outcome: {
        status: 'failed',
        exitCode,
        error: record.error ?? (stderr || `exit code ${exitCode}`),
      },
      canRetry,
      usageLimitStop,
      workedMs,
    };
  }
  return {
    outcome: { status: record.error === null ? 'succeeded' : 'failed', exitCode },
    canRetry,
    usageLimitStop,
    workedMs,
  };
}

function addSpend(before: number | null, after: number | null): number | null {
  return before === null && after === null ? null : (before ?? 0) + (after ?? 0);
}

// Each process reports its own spend, so the run's adds up over the processes of its session.
async function addingSpend<T>(record: RunRecord, work: () => Promise<T>): Promise<T> {
  const spent = {
    costUsd: record.costUsd,
    numTurns: record.numTurns,
    durationMs: record.durationMs,
    tokens: record.tokens,
  };
  Object.assign(record, {
    costUsd: null,
    numTurns: null,
    durationMs: null,
    tokens: null,
    resultText: null,
    error: null,
  });
  const result = await work();
  record.costUsd = addSpend(spent.costUsd, record.costUsd);
  record.numTurns = addSpend(spent.numTurns, record.numTurns);
  record.durationMs = addSpend(spent.durationMs, record.durationMs);
  record.tokens = addTokenCounts(spent.tokens, record.tokens);
  return result;
}

interface LimitedRun extends AgentRun {
  context: RunContext;
}

// Each time a usage limit stops the agent, the run waits for the reset and continues the session.
async function runWaitingOutLimits(run: LimitedRun): Promise<AttemptEnd> {
  const { routine, agent, record, context } = run;
  let exit = await runAgent(run);
  let workedMs = exit.workedMs;
  for (;;) {
    const stop = routine.onUsageLimit === 'wait' ? exit.usageLimitStop : null;
    const wait = stop === null ? null : planUsageLimitWait(stop);
    const invocation =
      wait === null || record.sessionId === null
        ? null
        : agent.buildReplyInvocation(context, record.sessionId, {
            text: CONTINUE_TEXT,
            source: 'usage_limit',
          });
    if (wait === null || invocation === null) {
      return { outcome: exit.outcome, canRetry: exit.canRetry && exit.usageLimitStop === null };
    }
    // A session continues after a usage limit only with tokens left in the run's budget.
    const tokensLeft = spendTokens(run.tokensLeft, record.tokens);
    if (routine.maxBudgetTokens !== null && tokensLeft !== null && tokensLeft <= 0) {
      return {
        outcome: {
          ...exit.outcome,
          status: 'failed',
          error: getTokenBudgetError(routine.maxBudgetTokens),
        },
        canRetry: false,
      };
    }

    appendLogEvent(record, { type: 'usage_limit_wait', ...wait });
    writeRunRecord({
      ...record,
      status: 'waiting',
      pid: process.pid,
      resultText: null,
      error: null,
      usageLimit: wait,
    });
    const action = await waitForAction(record, wait.continuesAt);
    appendLogEvent(record, {
      type: 'usage_limit_end',
      at: new Date().toISOString(),
      outcome: match(action)
        .with('stop', (): UsageLimitOutcome => 'stopped')
        .with('continue', (): UsageLimitOutcome => 'continued')
        .exhaustive(),
    });
    if (isMatching('stop', action)) {
      deleteQueuedMessages(record);
      return {
        outcome: {
          ...exit.outcome,
          status: 'failed',
          error:
            exit.outcome.error ??
            record.error ??
            `Stopped waiting for the ${getUsageLimitLabel(wait.limit)} to reset`,
        },
        canRetry: false,
      };
    }

    exit = await addingSpend(record, () =>
      runAgent({
        ...run,
        routine: { ...routine, before: null },
        invocation,
        timeoutMs: routine.timeoutMinutes * MINUTE_MS - workedMs,
        tokensLeft,
      }),
    );
    workedMs += exit.workedMs;
  }
}

// An attempt that stops with an error is tried again after a while, up to the routine's retries. The
// next attempt continues the session when there is one, and starts over with the before hook when not.
async function runRetryingErrors(run: LimitedRun): Promise<Partial<RunRecord>> {
  const { routine, agent, record } = run;
  const getRunBudgetLeft = () => getBudgetLeft(routine.maxBudgetUsd, record.costUsd);
  const getRunTokensLeft = () => spendTokens(routine.maxBudgetTokens, record.tokens);
  let end = await runWaitingOutLimits(run);
  for (
    let attempt = 1;
    checkShouldRetry(end, attempt, routine.retries, getRunBudgetLeft(), getRunTokensLeft());
    attempt += 1
  ) {
    const context: RunContext = {
      ...run.context,
      routine: { ...run.context.routine, maxBudgetUsd: getRunBudgetLeft() },
    };
    const sessionInvocation =
      record.sessionId === null
        ? null
        : agent.buildReplyInvocation(context, record.sessionId, {
            text: RETRY_TEXT,
            source: 'retry',
          });
    const retry = planRetry({
      attempt,
      retries: routine.retries,
      error: end.outcome.error ?? record.error ?? 'The run stopped with an error',
      continuesSession: sessionInvocation !== null,
    });
    appendLogEvent(record, { type: 'retry_wait', ...retry });
    writeRunRecord({
      ...record,
      status: 'retrying',
      pid: process.pid,
      resultText: null,
      error: null,
      retry,
    });
    const action = await waitForAction(record, retry.continuesAt);
    appendLogEvent(record, {
      type: 'retry_end',
      at: new Date().toISOString(),
      outcome: match(action)
        .with('stop', (): RetryOutcome => 'stopped')
        .with('continue', (): RetryOutcome => 'retried')
        .exhaustive(),
    });
    if (isMatching('stop', action)) {
      deleteQueuedMessages(record);
      return end.outcome;
    }

    record.retry = retry;
    // The runner's own pid keeps the run from being reconciled as aborted until its agent starts.
    writeRunRecord({ ...record, pid: process.pid });
    const tokensLeft = getRunTokensLeft();
    end = await addingSpend(record, () =>
      runWaitingOutLimits({
        ...run,
        routine: sessionInvocation === null ? routine : { ...routine, before: null },
        invocation: sessionInvocation ?? agent.buildInvocation(context),
        tokensLeft,
        context,
      }),
    );
  }
  return end.outcome;
}

interface WorkPlace {
  routine: Routine;
  error: string | null;
}

// With worktree: true the run works in a worktree of its own, so everything starts in its cwd.
async function prepareWorkPlace(routine: Routine, record: RunRecord): Promise<WorkPlace> {
  if (!routine.worktree || !fs.existsSync(routine.cwd)) return { routine, error: null };
  try {
    record.worktree = await createWorktree(routine.name, record.id, routine.cwd);
    return { routine: { ...routine, cwd: record.worktree.cwd }, error: null };
  } catch (error) {
    return { routine, error: getErrorMessage(error) };
  }
}

export async function runRoutine(
  routine: Routine,
  options: RunOptions,
  hookTimeoutMs = HOOK_TIMEOUT_MS,
): Promise<RunRecord> {
  const agent = getAgent(routine.agent);
  const id = options.runId ?? createUniqueRunId(routine.name);
  fs.mkdirSync(getRunsDir(routine.name), { recursive: true });
  const record: RunRecord = {
    id,
    routine: routine.name,
    agent: routine.agent,
    account: routine.account,
    trigger: options.trigger,
    scheduledFor: options.scheduledFor ?? null,
    startedAt: new Date().toISOString(),
    endedAt: null,
    status: 'running',
    pid: null,
    runnerPid: process.pid,
    exitCode: null,
    sessionId: null,
    resumeCommand: null,
    model: routine.model,
    costUsd: null,
    numTurns: null,
    durationMs: null,
    resultText: null,
    error: null,
    logFile: getRunLogFile(routine.name, id),
    replyPid: null,
    conversation: options.conversation ?? null,
    usageLimit: null,
    retry: null,
    tokens: null,
    blockedActions: [],
    memorySentAt: null,
    worktree: null,
    metrics: null,
    startedAfter: options.startedAfter ?? null,
    flowRun: options.flowRun ?? null,
  };

  const checkError = takeCheckError(routine.name, id);
  const workPlace =
    checkError === null ? await prepareWorkPlace(routine, record) : { routine, error: checkError };
  const workRoutine = workPlace.routine;
  const prompt = takePrompt(routine.name, id) ?? routine.prompt;
  const payload = takePayload(routine.name, id);
  const withPayload = payload === null ? prompt : appendPayload(prompt, payload, options.trigger);
  const memory = routine.memory ? readMemory(routine.name) : null;
  const withMemory = memory === null ? withPayload : appendMemory(withPayload, memory);
  const task = {
    ...workRoutine,
    prompt: routine.metrics.length === 0 ? withMemory : appendMetrics(withMemory, routine.metrics),
  };
  const context: RunContext = { routine: task, runId: id, trigger: options.trigger };
  const invocation = agent.buildInvocation(context);
  const outcome: Partial<RunRecord> =
    workPlace.error === null
      ? await runRetryingErrors({
          routine: workRoutine,
          agent,
          invocation,
          record,
          hookTimeoutMs,
          timeoutMs: routine.timeoutMinutes * MINUTE_MS,
          tokensLeft: routine.maxBudgetTokens,
          persist: writeRunRecord,
          context,
        })
      : { status: 'failed', error: workPlace.error };
  if (memory !== null) {
    record.resultText = keepMemoryUpdate(routine.name, id, record.resultText, memory);
  }
  if (routine.metrics.length > 0 && record.resultText !== null) {
    const { text, values } = splitMetricsBlock(record.resultText);
    record.resultText = text;
    record.metrics = pickMetrics(values, routine.metrics);
  }
  if (record.worktree !== null) record.worktree = await refreshWorktree(record.worktree);
  const finished: RunRecord = { ...record, ...outcome, endedAt: new Date().toISOString() };
  try {
    if (routine.after !== null) {
      // The agent has exited, so the runner's own pid keeps the run from being reconciled as aborted.
      writeRunRecord({ ...record, status: 'running', pid: process.pid });
      await runHook({
        type: 'after_hook',
        command: routine.after,
        cwd: fs.existsSync(workRoutine.cwd) ? workRoutine.cwd : config.projectRoot,
        env: {
          ...invocation.env,
          KOMBINAT_ROUTINE: finished.routine,
          KOMBINAT_RUN_ID: finished.id,
          KOMBINAT_TRIGGER: finished.trigger,
          KOMBINAT_FLOW_RUN: formatRunKey(toFlowRunKey(finished)),
          KOMBINAT_RUN_STATUS: finished.status,
        },
        input: `${JSON.stringify(finished)}\n`,
        timeoutMs: hookTimeoutMs,
        logFile: record.logFile,
      });
    }
  } finally {
    if (finished.worktree !== null) finished.worktree = await settleWorktree(finished.worktree);
    finished.replyPid = getQueuedReplyPid(finished);
    writeRunRecord(finished);
  }
  return finished;
}

// The runner goes on to the queued messages at once, so the run counts as replying in between.
function getQueuedReplyPid(run: RunRecord): number | null {
  return listQueuedMessages(run).length > 0 ? process.pid : null;
}

// The messages the agent did not read while it worked continue its session once the run ends, together.
export async function replyToQueuedMessages(routine: Routine, run: RunRecord): Promise<RunRecord> {
  let latest = run;
  for (
    let messages = takeQueuedMessages(latest);
    messages.length > 0;
    messages = takeQueuedMessages(latest)
  ) {
    const text = messages.map(message => message.text).join('\n\n');
    appendLogEvent(latest, { type: 'message', text, source: 'dashboard' });
    latest = await replyToRun(routine, latest);
  }
  return latest;
}

interface ReplyWorktree {
  worktree: RunWorktree | null;
  error: string | null;
}

async function prepareReplyWorktree(run: RunRecord): Promise<ReplyWorktree> {
  if (run.worktree === null) return { worktree: null, error: null };
  try {
    return { worktree: await restoreWorktree(run.worktree), error: null };
  } catch (error) {
    return {
      worktree: run.worktree,
      error: `Could not bring back the worktree: ${getErrorMessage(error)}`,
    };
  }
}

// Resumes the run's session with the last message of its log. The hooks belong to the run, not to replies.
export async function replyToRun(routine: Routine, run: RunRecord): Promise<RunRecord> {
  const agent = getAgent(run.agent);
  const memoryReadAt = new Date().toISOString();
  const memory = routine.memory ? readMemory(routine.name) : null;
  const isMemorySent =
    memory !== null &&
    checkHasMemoryChangedSince(routine.name, run.id, run.memorySentAt ?? run.startedAt);
  const { worktree, error: worktreeError } = await prepareReplyWorktree(run);
  const replying: RunRecord = {
    ...run,
    replyPid: process.pid,
    memorySentAt: isMemorySent ? memoryReadAt : run.memorySentAt,
    worktree,
  };
  writeRunRecord(replying);
  // The session lives in the login the run started on, whatever the routine names now.
  const workRoutine = {
    ...routine,
    account: run.account,
    cwd: worktree === null ? routine.cwd : worktree.cwd,
  };
  const message = readLastMessage(run);
  const invocation =
    routine.agent === run.agent && run.sessionId !== null && message !== null
      ? agent.buildReplyInvocation(
          { routine: workRoutine, runId: run.id, trigger: run.trigger },
          run.sessionId,
          memory === null
            ? message
            : {
                ...message,
                text: isMemorySent
                  ? appendMemory(message.text, memory)
                  : appendMemoryReminder(message.text),
              },
        )
      : null;
  // A reply that allows the blocked actions reports what it is still blocked from. Until it succeeds, the run keeps them.
  const isAllowing = message?.allowedTools !== undefined;
  const session: RunRecord = {
    ...replying,
    error: null,
    blockedActions: isAllowing ? [] : run.blockedActions,
  };
  const outcome: Partial<RunRecord> =
    worktreeError !== null
      ? { status: 'failed', error: worktreeError }
      : invocation === null
        ? { status: 'failed', error: `This ${run.agent} run has no session to continue` }
        : (
            await runAgent({
              routine: { ...workRoutine, before: null },
              agent,
              invocation,
              record: session,
              hookTimeoutMs: HOOK_TIMEOUT_MS,
              timeoutMs: routine.timeoutMinutes * MINUTE_MS,
              tokensLeft: routine.maxBudgetTokens,
              persist: ({ sessionId, resumeCommand }) =>
                writeRunRecord({ ...replying, sessionId, resumeCommand }),
            })
          ).outcome;
  if (memory !== null) keepMemoryUpdate(routine.name, run.id, session.resultText, memory);
  const isSucceeded = isMatching({ status: 'succeeded' }, outcome);
  // An error the agent reported is in its own events already.
  if (!isSucceeded && session.error === null) {
    appendLogEvent(run, { type: 'reply_error', error: outcome.error ?? 'The reply failed' });
  }
  const finished: RunRecord = {
    ...run,
    memorySentAt: isSucceeded ? replying.memorySentAt : run.memorySentAt,
    sessionId: session.sessionId,
    resumeCommand: session.resumeCommand,
    replyPid: null,
    blockedActions: isAllowing && !isSucceeded ? run.blockedActions : session.blockedActions,
    worktree: worktree === null ? null : await settleWorktree(worktree),
  };
  finished.replyPid = getQueuedReplyPid(finished);
  writeRunRecord(finished);
  return finished;
}
