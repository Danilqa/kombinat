import fs from 'node:fs';
import path from 'node:path';

import { isMatching } from 'ts-pattern';

import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { compareRunsByNewest } from 'domains/run/runs-page';
import { runRecordSchema } from 'domains/run/schemas';
import { checkHasRunEnded, checkIsRunActive } from 'domains/run/status';
import type { RunRecord } from 'domains/run/types';

import { config } from '../../config';
import { readJsonFile, writeJsonFile } from '../../utils/json';
import { appendLogEvent } from './event-log';

export function getRunsDir(routine: RoutineName): string {
  return path.join(config.stateDir, 'runs', routine);
}

export function getRunLogFile(routine: RoutineName, id: RunId): string {
  return path.join(getRunsDir(routine), `${id}.jsonl`);
}

export function ensureStateDirs(): void {
  fs.mkdirSync(path.join(config.stateDir, 'runs'), { recursive: true });
}

export function writeRunRecord(record: RunRecord): void {
  writeJsonFile(path.join(getRunsDir(record.routine), `${record.id}.json`), record);
}

export function readRunRecord(routine: RoutineName, id: RunId): RunRecord | null {
  return readJsonFile(path.join(getRunsDir(routine), `${id}.json`), runRecordSchema);
}

export function checkIsProcessAlive(pid: number | null): boolean {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// The runner outlives its agent: it still writes the log and the result once the agent has exited.
function checkIsAbandoned(record: RunRecord): boolean {
  if (record.replyPid !== null) return !checkIsProcessAlive(record.replyPid);
  if (checkHasRunEnded(record)) return false;
  return !checkIsProcessAlive(record.pid) && !checkIsProcessAlive(record.runnerPid);
}

function reconcileRecord(listed: RunRecord): RunRecord {
  if (!checkIsAbandoned(listed)) return listed;
  // A process can write its last record and exit after the folder was read.
  const record = readRunRecord(listed.routine, listed.id);
  if (record === null) return listed;
  if (!checkIsAbandoned(record)) return record;
  if (record.replyPid !== null) {
    const reconciled: RunRecord = { ...record, replyPid: null };
    appendLogEvent(record, { type: 'reply_error', error: 'Reply process disappeared' });
    writeRunRecord(reconciled);
    return reconciled;
  }
  const endedAt = new Date().toISOString();
  const isRetrying = isMatching({ status: 'retrying' }, record);
  const reconciled: RunRecord = {
    ...record,
    status: 'aborted',
    endedAt,
    error: 'Runner process disappeared',
    usageLimit: null,
    // The attempt it waited for never started.
    retry: isRetrying ? null : record.retry,
  };
  if (record.usageLimit !== null) {
    appendLogEvent(record, { type: 'usage_limit_end', at: endedAt, outcome: 'stopped' });
  }
  if (isRetrying) {
    appendLogEvent(record, { type: 'retry_end', at: endedAt, outcome: 'stopped' });
  }
  writeRunRecord(reconciled);
  return reconciled;
}

interface CachedRuns {
  mtimeMs: number;
  records: RunRecord[];
}

// A folder that changed a moment ago can change again within the same timestamp.
const SETTLED_MS = 2000;
const cachedRuns = new Map<string, CachedRuns>();

// Records are written by a rename, never in place, so each change sets the time of their folder.
function readRecords(dir: string): RunRecord[] {
  const mtimeMs = fs.statSync(dir, { throwIfNoEntry: false })?.mtimeMs;
  if (mtimeMs === undefined) return [];
  const cached = cachedRuns.get(dir);
  if (cached?.mtimeMs === mtimeMs) return cached.records;
  const records = fs
    .readdirSync(dir)
    .filter(entry => entry.endsWith('.json'))
    .flatMap(entry => readJsonFile(path.join(dir, entry), runRecordSchema) ?? []);
  if (Date.now() - mtimeMs > SETTLED_MS) cachedRuns.set(dir, { mtimeMs, records });
  return records;
}

function readRuns(routine: RoutineName, since: Date | null = null): RunRecord[] {
  return readRecords(getRunsDir(routine))
    .filter(record => since === null || new Date(record.startedAt) >= since)
    .map(reconcileRecord);
}

export function listRuns(routine: RoutineName): RunRecord[] {
  return readRuns(routine).sort(compareRunsByNewest);
}

export function listRunsSince(routine: RoutineName, since: Date): RunRecord[] {
  return readRuns(routine, since).sort(compareRunsByNewest);
}

export function listAllRuns(): RunRecord[] {
  const root = path.join(config.stateDir, 'runs');
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .flatMap(routine => readRuns(routineNameSchema.parse(routine)))
    .sort(compareRunsByNewest);
}

export function getRunningRuns(): RunRecord[] {
  return listAllRuns().filter(checkIsRunActive);
}
