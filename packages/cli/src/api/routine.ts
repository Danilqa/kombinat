import path from 'node:path';

import { match } from 'ts-pattern';

import { routineNameSchema } from 'domains/routine/ids';
import { decideSaveMemory } from 'domains/routine/memory';
import { decideCancelOneTimeRun, decideScheduleOneTimeRun } from 'domains/routine/one-time-runs';
import type { ROUTINE_ROUTES } from 'domains/routine/routes';
import { decideStartRun } from 'domains/routine/start-run';
import { buildRoutineSummary } from 'domains/routine/summary';
import type { ChainLink, RoutineDetail, RoutineSummary } from 'domains/routine/types';
import { listChain } from 'domains/routine/chain';
import { getRoutineExistsError } from 'domains/routine/name';
import { getScheduleLabel } from 'domains/routine/utils';
import { TOKEN_USAGE_DAYS } from 'domains/run/constants';
import { buildTokenUsages } from 'domains/run/tokens';
import type { RunRecord, TokenUsage } from 'domains/run/types';
import type { OneTimeRun } from 'domains/scheduler/types';
import { listRoutineOneTimeRuns } from 'domains/scheduler/utils';
import { decideAddRoutine } from 'domains/template/add-routine';
import { ROUTINE_TEMPLATES } from 'domains/template/templates';
import { getDayWindowStart } from 'utils/date-time';
import { checkIsApiError, fail, failWith, ok, type ApiResponse } from 'utils/response';

import { config } from '../config';
import { readRoutineMemory, writeMemory } from '../domains/routine/memory';
import { loadRoutines } from '../domains/routine/storage';
import { addRoutineFromTemplate } from '../domains/routine/templates';
import type { Routine } from '../domains/routine/types';
import { checkIsRunning, checkIsStarting, startDetachedRuns } from '../domains/run/launcher';
import {
  cancelQueuedRuns,
  listRoutineQueuedRuns,
  readQueuedRuns,
} from '../domains/run/queued-runs';
import { listRuns, listRunsSince } from '../domains/run/storage';
import { getSkips, readOneTimeRuns, writeOneTimeRuns } from '../domains/scheduler/storage';
import { startQueuedRuns } from '../domains/scheduler/tick';
import { listWebhookCalls } from '../domains/webhook/call-log';
import { countQueuedWebhooks, listQueuedWebhooks } from '../domains/webhook/queue';
import { withRoutine } from './response';
import type { ApiHandlers } from './response';
import { handleWebhook } from './webhook';

function toRoutineSummary(
  routine: Routine,
  runs: RunRecord[],
  oneTimeRuns: OneTimeRun[],
  tokenUsage: TokenUsage | null,
  hasQueuedRuns: boolean,
): RoutineSummary {
  return buildRoutineSummary({
    settings: routine,
    runs,
    oneTimeRuns,
    lastSkip: getSkips(routine.name).at(-1) ?? null,
    queuedWebhooks: countQueuedWebhooks(routine.name),
    tokenUsage,
    isStarting: checkIsStarting(routine.name),
    hasQueuedRuns,
    file: path.relative(config.projectRoot, routine.file),
    now: new Date(),
  });
}

function getChain(routine: Routine, routines: Routine[]): ChainLink[] {
  return listChain(routines, routine.name).map(link => ({
    name: link.name,
    scheduleHuman: getScheduleLabel(link.schedule),
    startsAfter: link.startsAfter,
    startsWhen: link.startsWhen,
    approval: link.approval,
    lastRun: listRuns(link.name)[0] ?? null,
  }));
}

function getRoutineSummaries(): RoutineSummary[] {
  const oneTimeRuns = readOneTimeRuns();
  const queuedRoutines = new Set(readQueuedRuns().map(queued => queued.routine));
  const routines = loadRoutines();
  const runsByRoutine = routines.map(routine => listRuns(routine.name));
  const tokenUsages = buildTokenUsages(runsByRoutine, new Date());
  return routines.map((routine, index) =>
    toRoutineSummary(
      routine,
      runsByRoutine[index] ?? [],
      listRoutineOneTimeRuns(oneTimeRuns, routine.name),
      tokenUsages[index] ?? null,
      queuedRoutines.has(routine.name),
    ),
  );
}

function getRoutineDetail(routine: Routine): ApiResponse {
  const oneTimeRuns = listRoutineOneTimeRuns(readOneTimeRuns(), routine.name);
  const runs = listRuns(routine.name);
  const now = new Date();
  const since = getDayWindowStart(now, TOKEN_USAGE_DAYS);
  const routines = loadRoutines();
  // The share needs the tokens of every other routine too.
  const otherRuns = routines
    .filter(other => other.name !== routine.name)
    .map(other => listRunsSince(other.name, since));
  const [tokenUsage = null] = buildTokenUsages([runs, ...otherRuns], now);
  const queuedRuns = listRoutineQueuedRuns(routine.name);
  const detail: RoutineDetail = {
    ...toRoutineSummary(routine, runs, oneTimeRuns, tokenUsage, queuedRuns.length > 0),
    prompt: routine.prompt,
    skips: getSkips(routine.name),
    queue: listQueuedWebhooks(routine.name),
    webhookCalls: listWebhookCalls(routine.name),
    oneTimeRuns,
    queuedRuns,
    memoryNotes: routine.memory ? readRoutineMemory(routine.name) : null,
    chain: getChain(routine, routines),
  };
  return ok(detail);
}

function addRoutine(body: Buffer): ApiResponse {
  const toAdd = decideAddRoutine(body.toString('utf8'), ROUTINE_TEMPLATES);
  if (checkIsApiError(toAdd)) return failWith(toAdd);
  const { template, name, choices } = toAdd;
  const added = addRoutineFromTemplate(template, { ...choices, name });
  return match(added)
    .with({ outcome: 'invalid' }, ({ error }) => fail(400, error))
    .with({ outcome: 'exists' }, () => failWith(getRoutineExistsError(name)))
    .with({ outcome: 'added' }, ({ file }) => ({
      status: 201,
      body: { ok: true, name, file: path.relative(config.projectRoot, file) },
    }))
    .exhaustive();
}

function scheduleOneTimeRun(routine: Routine, body: Buffer): ApiResponse {
  const change = decideScheduleOneTimeRun(body.toString('utf8'), {
    routine: routine.name,
    isEnabled: routine.enabled,
    oneTimeRuns: readOneTimeRuns(),
    now: new Date(),
  });
  if (checkIsApiError(change)) return failWith(change);
  writeOneTimeRuns(change.oneTimeRuns);
  return ok({ ok: true });
}

function cancelOneTimeRun(routine: Routine, body: Buffer): ApiResponse {
  const change = decideCancelOneTimeRun(body.toString('utf8'), {
    routine: routine.name,
    oneTimeRuns: readOneTimeRuns(),
  });
  if (checkIsApiError(change)) return failWith(change);
  writeOneTimeRuns(change.oneTimeRuns);
  return ok({ ok: true });
}

function saveMemory(routine: Routine, body: Buffer): ApiResponse {
  const notes = decideSaveMemory(body.toString('utf8'), {
    routine: routine.name,
    hasMemory: routine.memory,
  });
  if (checkIsApiError(notes)) return failWith(notes);
  writeMemory(routine.name, notes.text, { by: 'user' });
  return ok({ ok: true });
}

function startRun(routine: Routine, body: Buffer): ApiResponse {
  const start = decideStartRun(body.toString('utf8'), {
    routine: routine.name,
    runs: routine.runs,
    maxParallel: routine.maxParallel,
    checkIsRunning: () => checkIsRunning(routine.name),
  });
  if (checkIsApiError(start)) return failWith(start);
  const runId = startDetachedRuns(
    routine.name,
    { trigger: 'manual' },
    { count: start.runs, maxParallel: start.maxParallel, prompt: start.prompt },
  );
  startQueuedRuns();
  return { status: 202, body: { ok: true, runId } };
}

function cancelRoutineQueuedRuns(routine: Routine): ApiResponse {
  cancelQueuedRuns(routine.name);
  return ok({ ok: true });
}

export const ROUTINE_HANDLERS: ApiHandlers<typeof ROUTINE_ROUTES> = {
  getRoutines: () => ok(getRoutineSummaries()),
  addRoutine: (_, context) => addRoutine(context.request.body),
  getRoutine: ({ name }) => withRoutine(routineNameSchema.parse(name), getRoutineDetail),
  startRoutineRun: ({ name }, context) =>
    withRoutine(routineNameSchema.parse(name), routine => startRun(routine, context.request.body)),
  cancelQueuedRuns: ({ name }) =>
    withRoutine(routineNameSchema.parse(name), cancelRoutineQueuedRuns),
  scheduleOneTimeRun: ({ name }, context) =>
    withRoutine(routineNameSchema.parse(name), routine =>
      scheduleOneTimeRun(routine, context.request.body),
    ),
  cancelOneTimeRun: ({ name }, context) =>
    withRoutine(routineNameSchema.parse(name), routine =>
      cancelOneTimeRun(routine, context.request.body),
    ),
  saveRoutineMemory: ({ name }, context) =>
    withRoutine(routineNameSchema.parse(name), routine =>
      saveMemory(routine, context.request.body),
    ),
  receiveWebhook: ({ name }, context) =>
    withRoutine(routineNameSchema.parse(name), routine => handleWebhook(routine, context)),
};
