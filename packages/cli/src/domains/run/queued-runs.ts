import path from 'node:path';

import type { RoutineName } from 'domains/routine/ids';
import { checkIsQueuedRunPaused } from 'domains/routine/queue';
import { queuedRunsFileSchema } from 'domains/run/schemas';
import type { QueuedRun } from 'domains/run/types';

import { config } from '../../config';
import { readJsonFile, writeJsonFile } from '../../utils/json';
import type { Routine } from '../routine/types';
import { takePayload, takePrompt } from './payload';

export const QUEUED_RUNS_FILE = 'queued-runs.json';

export type RoutineState = Pick<Routine, 'name' | 'enabled'>;

const queuedRunsFile = () => path.join(config.stateDir, QUEUED_RUNS_FILE);

export function readQueuedRuns(): QueuedRun[] {
  return readJsonFile(queuedRunsFile(), queuedRunsFileSchema)?.runs ?? [];
}

export function writeQueuedRuns(runs: QueuedRun[]): void {
  writeJsonFile(queuedRunsFile(), { runs });
}

export function queueRuns(runs: QueuedRun[]): void {
  if (runs.length === 0) return;
  writeQueuedRuns([...readQueuedRuns(), ...runs]);
}

export function listRoutineQueuedRuns(routine: RoutineName): QueuedRun[] {
  return readQueuedRuns().filter(run => run.routine === routine);
}

export function checkHasQueuedRuns(routine: RoutineState): boolean {
  return readQueuedRuns().some(
    run => run.routine === routine.name && !checkIsQueuedRunPaused(run, routine.enabled),
  );
}

// A run that never starts must not leave its prompt or payload behind.
export function dropQueuedRun(run: QueuedRun): void {
  takePrompt(run.routine, run.id);
  takePayload(run.routine, run.id);
}

export function cancelQueuedRuns(cancelled: QueuedRun[]): void {
  if (cancelled.length === 0) return;
  const isCancelled = (run: QueuedRun) =>
    cancelled.some(drop => drop.routine === run.routine && drop.id === run.id);
  writeQueuedRuns(readQueuedRuns().filter(run => !isCancelled(run)));
  for (const run of cancelled) dropQueuedRun(run);
}
