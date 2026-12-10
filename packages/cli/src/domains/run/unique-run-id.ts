import fs from 'node:fs';

import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { createRunId } from 'domains/run/run-id';
import { MINUTE_MS } from 'utils/date-time';

import { listRoutineQueuedRuns } from './queued-runs';
import { getQueuedWebhookRunId, getRunsDir, getWebhookQueueDir } from './storage';

let issuedMinute: number | null = null;
const issuedIds = new Set<RunId>();

function readEntries(dir: string): string[] {
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
}

function toStem(name: string): string {
  return name.split('.', 1)[0] ?? name;
}

function collectTakenRunIds(routine: RoutineName): Set<string> {
  const runFiles = readEntries(getRunsDir(routine)).map(toStem);
  const queuedWebhooks = readEntries(getWebhookQueueDir(routine))
    .filter(entry => entry.endsWith('.payload'))
    .map(getQueuedWebhookRunId);
  const queuedRuns = listRoutineQueuedRuns(routine).map(run => run.id);
  return new Set([...runFiles, ...queuedWebhooks, ...queuedRuns]);
}

export function createUniqueRunId(routine: RoutineName, now = new Date()): RunId {
  const minute = Math.floor(now.getTime() / MINUTE_MS);
  if (minute !== issuedMinute) {
    issuedIds.clear();
    issuedMinute = minute;
  }
  const taken = collectTakenRunIds(routine);
  const id = createRunId(now, candidate => issuedIds.has(candidate) || taken.has(candidate));
  issuedIds.add(id);
  return id;
}
