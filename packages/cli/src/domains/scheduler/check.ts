import fs from 'node:fs';

import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';

import type { Routine } from '../routine/types';
import type { HookEvent } from '../run/event-log';
import { getHookError, HOOK_TIMEOUT_MS, prepareRunAfterHook, runHookCommand } from '../run/hooks';
import { createUniqueRunId } from '../run/unique-run-id';

// EX_CONFIG, as for the webhook gate: crashes exit with 1 or 2, never with this.
const CHECK_SKIP_EXIT_CODE = 78;
const SKIP_OUTPUT_LENGTH = 500;

interface StartDecision {
  outcome: 'start';
  event: HookEvent | null;
  error: string | null;
}

interface SkipDecision {
  outcome: 'skip';
  output: string | null;
}

type CheckDecision = StartDecision | SkipDecision;

const checkingRoutines = new Set<RoutineName>();

export function checkIsChecking(routineName: RoutineName): boolean {
  return checkingRoutines.has(routineName);
}

export async function runCheck(
  routine: Routine,
  check: string,
  timeoutMs = HOOK_TIMEOUT_MS,
): Promise<CheckDecision> {
  // The run's preflight reports a missing cwd better than a shell that fails to start.
  if (!fs.existsSync(routine.cwd)) return { outcome: 'start', event: null, error: null };
  checkingRoutines.add(routine.name);
  try {
    const result = await runHookCommand({
      type: 'check',
      command: check,
      cwd: routine.cwd,
      env: { ...process.env, KOMBINAT_ROUTINE: routine.name },
      input: '',
      timeoutMs,
    });
    if (result.exitCode === CHECK_SKIP_EXIT_CODE && !result.isTimedOut) {
      return { outcome: 'skip', output: result.output.slice(0, SKIP_OUTPUT_LENGTH) || null };
    }
    return {
      outcome: 'start',
      event: result.event,
      error: getHookError('check', result, timeoutMs),
    };
  } finally {
    checkingRoutines.delete(routine.name);
  }
}

export function prepareCheckedRun(routineName: RoutineName, decision: StartDecision): RunId {
  if (decision.event === null) return createUniqueRunId(routineName);
  return prepareRunAfterHook(routineName, decision.event, decision.error);
}
