import fs from 'node:fs';
import path from 'node:path';

import type { RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { createRunId } from 'domains/run/utils';

import { config } from '../../config';
import { readQueuedRuns } from './queued-runs';
import { getRunsDir } from './storage';

const MINUTE_MS = 60_000;

let issuedMinute: number | null = null;
const issuedIds = new Set<RunId>();

function readEntries(dir: string): string[] {
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
}

const toStem = (name: string) => name.split('.', 1)[0] ?? name;

function collectTakenRunIds(routine: RoutineName): Set<string> {
  const runFiles = readEntries(getRunsDir(routine)).map(toStem);
  const queuedWebhooks = readEntries(path.join(config.stateDir, 'queue', routine)).map(entry =>
    toStem(entry.slice(entry.indexOf('-') + 1)),
  );
  const queuedRuns = readQueuedRuns()
    .filter(run => run.routine === routine)
    .map(run => run.id);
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
