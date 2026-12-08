import fs from 'node:fs';
import path from 'node:path';

import { match, P } from 'ts-pattern';
import { z } from 'zod';

import type { RoutineName } from 'domains/routine/ids';

import { config } from '../../config';
import { parseJson, readJsonFile, writeJsonFile } from '../../utils/json';
import type { Routine } from '../routine/types';
import type { HookEvent } from '../run/event-log';
import { appendHookEvent, getHookError, HOOK_TIMEOUT_MS, runHookCommand } from '../run/hooks';
import { checkIsRunning, startDetachedRun } from '../run/launcher';
import { writeCheckError } from '../run/payload';
import { getRunLogFile, getRunsDir } from '../run/storage';
import { createUniqueRunId } from '../run/unique-run-id';
import { logWebhookCall } from './call-log';
import { startOrQueueRun } from './receive';

// How many ids of items that are no longer listed stay known, in case they are listed again.
export const UNLISTED_SEEN_LIMIT = 1000;
const LINE_PREVIEW_CHARS = 200;

const polledLineSchema = z.object({
  id: z
    .union([z.string(), z.number()])
    .transform(id => String(id).trim())
    .refine(id => id !== ''),
  body: z.unknown().optional(),
  conversation: z.string().trim().min(1).optional(),
});

const pollStateSchema = z.object({
  polledAt: z.string(),
  // null until a poll succeeds, which only notes the items that are there.
  seen: z.array(z.string()).nullable(),
  // A failed run reports only the first failure of several in a row.
  isFailureReported: z.boolean(),
});

type PollState = z.infer<typeof pollStateSchema>;

export interface PolledItem {
  id: string;
  body: string;
  conversation: string | null;
}

interface ListedOutput {
  outcome: 'listed';
  items: PolledItem[];
}

interface InvalidOutput {
  outcome: 'invalid';
  error: string;
}

type PollOutput = ListedOutput | InvalidOutput;

const pollingRoutines = new Set<RoutineName>();

function getPollStateFile(routine: RoutineName): string {
  return path.join(config.stateDir, 'polls', `${routine}.json`);
}

export function readPollState(routine: RoutineName): PollState | null {
  return readJsonFile(getPollStateFile(routine), pollStateSchema);
}

function countItems(count: number): string {
  return count === 1 ? '1 item' : `${count} items`;
}

function toBody(body: unknown, line: string): string {
  if (body === undefined || body === null) return line;
  return typeof body === 'string' ? body : JSON.stringify(body);
}

// One item per line, and an id that is printed twice counts once.
export function parsePollOutput(stdout: string): PollOutput {
  const items = new Map<string, PolledItem>();
  const lines = stdout
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line !== '');
  for (const line of lines) {
    const parsed = polledLineSchema.safeParse(parseJson(line));
    if (!parsed.success) {
      return {
        outcome: 'invalid',
        error: `webhookPoll must print one JSON object with an id per line, got: ${line.slice(0, LINE_PREVIEW_CHARS)}`,
      };
    }
    const { id, body, conversation = null } = parsed.data;
    if (!items.has(id)) items.set(id, { id, body: toBody(body, line), conversation });
  }
  return { outcome: 'listed', items: [...items.values()] };
}

// The ids that are still listed are all kept, so a long list never starts its items again.
export function mergeSeenIds(seen: string[], listed: string[], handled: Set<string>): string[] {
  const listedIds = new Set(listed);
  const seenIds = new Set(seen);
  return [
    ...seen.filter(id => !listedIds.has(id)).slice(-UNLISTED_SEEN_LIMIT),
    ...listed.filter(id => seenIds.has(id) || handled.has(id)),
  ];
}

// A tick may come a moment early, so half a tick counts as on time.
export function checkIsPollDue(routine: Routine, now: Date): boolean {
  if (routine.webhookPollMinutes === null || pollingRoutines.has(routine.name)) return false;
  const state = readPollState(routine.name);
  if (state === null) return true;
  const waitMs = routine.webhookPollMinutes * 60_000 - config.tickSeconds * 500;
  return now.getTime() - new Date(state.polledAt).getTime() >= waitMs;
}

// As a failed check does, so a broken poll shows in the Inbox and reaches the after hook.
function startFailedRun(routine: RoutineName, event: HookEvent, error: string): void {
  const runId = createUniqueRunId(routine);
  fs.mkdirSync(getRunsDir(routine), { recursive: true });
  appendHookEvent(getRunLogFile(routine, runId), event);
  writeCheckError(routine, runId, error);
  startDetachedRun(routine, { trigger: 'webhook', runId });
}

// An item that finds the queue full or the routine disabled stays new for the next poll.
function startNewItems(routine: Routine, items: PolledItem[]): Set<string> {
  const handled = new Set<string>();
  for (const item of items) {
    const receivedAt = new Date();
    const outcome = startOrQueueRun(routine, item.body, item.conversation);
    const isHandled = match(outcome)
      .with({ outcome: P.union('started', 'continued', 'queued') }, () => true)
      .otherwise(() => false);
    if (!isHandled) break;
    handled.add(item.id);
    logWebhookCall(routine.name, {
      receivedAt,
      outcome,
      status: 200,
      source: 'poll',
      body: Buffer.from(item.body),
    });
  }
  return handled;
}

// Resolves to a line for the daemon's log, or null when the poll found nothing new.
export async function pollWebhooks(
  routine: Routine,
  command: string,
  now = new Date(),
  timeoutMs = HOOK_TIMEOUT_MS,
): Promise<string | null> {
  pollingRoutines.add(routine.name);
  try {
    const result = await runHookCommand({
      type: 'webhook_poll',
      command,
      cwd: config.projectRoot,
      env: { ...process.env, KOMBINAT_ROUTINE: routine.name },
      input: '',
      timeoutMs,
    });
    const hookError = getHookError('webhookPoll', result, timeoutMs);
    const output: PollOutput =
      hookError === null
        ? parsePollOutput(result.stdout)
        : { outcome: 'invalid', error: hookError };
    const state = readPollState(routine.name);
    const polledAt = now.toISOString();
    return match(output)
      .with({ outcome: 'invalid' }, ({ error }) => {
        const isReported = state?.isFailureReported ?? false;
        const canReport = !isReported && !checkIsRunning(routine.name);
        if (canReport) startFailedRun(routine.name, result.event, error);
        writeJsonFile(getPollStateFile(routine.name), {
          polledAt,
          seen: state?.seen ?? null,
          isFailureReported: isReported || canReport,
        });
        return `webhookPoll of ${routine.name} failed: ${error}`;
      })
      .with({ outcome: 'listed' }, ({ items }) => {
        const listed = items.map(item => item.id);
        const seen = state?.seen ?? null;
        if (seen === null) {
          writeJsonFile(getPollStateFile(routine.name), {
            polledAt,
            seen: listed,
            isFailureReported: false,
          });
          return `polled ${routine.name}: noted ${countItems(listed.length)}, new ones start runs`;
        }
        const seenIds = new Set(seen);
        const newItems = items.filter(item => !seenIds.has(item.id));
        const handled = startNewItems(routine, newItems);
        writeJsonFile(getPollStateFile(routine.name), {
          polledAt,
          seen: mergeSeenIds(seen, listed, handled),
          isFailureReported: false,
        });
        if (newItems.length === 0) return null;
        const waiting = newItems.length - handled.size;
        const found = `polled ${routine.name}: ${countItems(newItems.length)} new`;
        return waiting === 0 ? found : `${found}, ${waiting} for a later poll`;
      })
      .exhaustive();
  } finally {
    pollingRoutines.delete(routine.name);
  }
}
