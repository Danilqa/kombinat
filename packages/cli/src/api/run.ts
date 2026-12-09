import { isMatching, match } from 'ts-pattern';

import { routineNameSchema } from 'domains/routine/ids';
import { decideAllowBlockedActions } from 'domains/run/blocked-actions';
import { RUNS_CURSOR_ERROR } from 'domains/run/constants';
import { runIdSchema } from 'domains/run/ids';
import { decideRunMessage } from 'domains/run/messages';
import type { RUN_ROUTES } from 'domains/run/routes';
import { filterRuns, paginateRuns, parseRunsPageQuery } from 'domains/run/runs-page';
import { checkIsRunActive } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';
import { decideWaitAction } from 'domains/run/wait-action';
import { decideRemoveWorktree } from 'domains/run/worktree';
import type { TranscriptItem } from 'domains/transcript/types';
import { checkIsApiError } from 'utils/response';

import type { Routine } from '../domains/routine/types';
import { readRunEvents } from '../domains/run/event-log';
import { checkIsRunning, startDetachedReply } from '../domains/run/launcher';
import { listQueuedMessages, queueMessage } from '../domains/run/messages';
import {
  checkIsProcessAlive,
  listAllRuns,
  listRuns,
  readRunRecord,
  writeRunRecord,
} from '../domains/run/storage';
import { buildRunTranscript } from '../domains/run/transcript';
import { requestWaitAction } from '../domains/run/usage-limit';
import { reconcileWorktree, removeWorktree } from '../domains/run/worktree';
import { fail, failWith, ok, withRoutine, withRun } from './response';
import type { ApiHandlers, ApiResponse } from './response';

export function getRunsPage(url: URL): ApiResponse {
  const query = parseRunsPageQuery(url.searchParams);
  if (query === null) return fail(400, RUNS_CURSOR_ERROR);
  const toPage = (runs: RunRecord[]) =>
    ok(paginateRuns(filterRuns(runs, query.search), query.cursor));
  if (query.routine === null) return toPage(listAllRuns());
  return withRoutine(query.routine, routine => toPage(listRuns(routine.name)));
}

export function getRun(run: RunRecord): ApiResponse {
  return ok(reconcileWorktree(run));
}

export async function removeRunWorktree(run: RunRecord): Promise<ApiResponse> {
  const removal = decideRemoveWorktree(run);
  if (checkIsApiError(removal)) return failWith(removal);
  const { worktree } = removal;
  if (!isMatching({ state: 'present' }, worktree)) return ok({ ok: true });
  return match(await removeWorktree(worktree))
    .with({ outcome: 'has_changes' }, () =>
      fail(
        409,
        `The worktree has changes that aren't committed. Commit them, or delete them with git worktree remove --force ${worktree.path}`,
      ),
    )
    .with({ outcome: 'removed' }, removed => {
      // Read again, so a reply that started meanwhile keeps its pid.
      const latest = readRunRecord(run.routine, run.id) ?? run;
      writeRunRecord({ ...latest, worktree: removed.worktree });
      return ok({ ok: true });
    })
    .exhaustive();
}

export function sendMessage(routine: Routine, run: RunRecord, body: Buffer): ApiResponse {
  const plan = decideRunMessage(body.toString('utf8'), {
    routine: routine.name,
    run,
    checkIsRoutineRunning: () => checkIsRunning(routine.name),
  });
  if (checkIsApiError(plan)) return failWith(plan);
  match(plan)
    .with({ delivery: 'queue' }, ({ text, timing }) => {
      queueMessage(run, { text, source: 'dashboard', timing });
    })
    .with({ delivery: 'reply' }, ({ text }) => {
      startDetachedReply(run, { text, source: 'dashboard' });
    })
    .exhaustive();
  return { status: 202, body: { ok: true } };
}

// The reply gets the rules for this session only. The routine's own settings stay as they are.
export function allowBlockedActions(routine: Routine, run: RunRecord): ApiResponse {
  const allowed = decideAllowBlockedActions({
    routine: routine.name,
    run,
    checkIsRoutineRunning: () => checkIsRunning(routine.name),
  });
  if (checkIsApiError(allowed)) return failWith(allowed);
  startDetachedReply(run, {
    text: allowed.message,
    source: 'dashboard',
    allowedTools: allowed.rules,
  });
  return { status: 202, body: { ok: true } };
}

export function sendWaitAction(run: RunRecord, action: string): ApiResponse {
  const request = decideWaitAction(action, { run, isRunnerAlive: checkIsProcessAlive(run.pid) });
  if (checkIsApiError(request)) return failWith(request);
  requestWaitAction(run, request.action);
  return { status: 202, body: { ok: true } };
}

// The runner of a run that is gone delivers nothing, so only an active run shows what is queued.
export function getRunTranscript(run: RunRecord): ApiResponse {
  const transcript = buildRunTranscript(run.agent, readRunEvents(run));
  if (!checkIsRunActive(run)) return ok(transcript);
  const queued = listQueuedMessages(run).map(
    ({ text, source, timing, sentAt }, index): TranscriptItem => ({
      kind: 'message',
      key: `queued-${sentAt}-${index}`,
      text,
      source,
      timing,
      isQueued: true,
    }),
  );
  return ok({ ...transcript, items: [...transcript.items, ...queued] });
}

export const RUN_HANDLERS: ApiHandlers<typeof RUN_ROUTES> = {
  getRunsPage: (_, { url }) => getRunsPage(url),
  getRun: ({ routine, id }) =>
    withRun(routineNameSchema.parse(routine), runIdSchema.parse(id), getRun),
  getRunTranscript: ({ routine, id }) =>
    withRun(routineNameSchema.parse(routine), runIdSchema.parse(id), getRunTranscript),
  sendRunMessage: ({ routine, id }, context) =>
    withRoutine(routineNameSchema.parse(routine), found =>
      withRun(found.name, runIdSchema.parse(id), run =>
        sendMessage(found, run, context.request.body),
      ),
    ),
  allowBlockedActions: ({ routine, id }) =>
    withRoutine(routineNameSchema.parse(routine), found =>
      withRun(found.name, runIdSchema.parse(id), run => allowBlockedActions(found, run)),
    ),
  sendWaitAction: ({ routine, id, action }) =>
    withRun(routineNameSchema.parse(routine), runIdSchema.parse(id), run =>
      sendWaitAction(run, action),
    ),
  removeRunWorktree: ({ routine, id }) =>
    withRun(routineNameSchema.parse(routine), runIdSchema.parse(id), removeRunWorktree),
};
