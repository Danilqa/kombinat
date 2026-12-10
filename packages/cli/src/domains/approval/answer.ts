import fs from 'node:fs';

import { findLatestAnswer } from 'domains/approval/answer';
import type { RunRecord } from 'domains/run/types';

import { readRunEvents } from '../run/event-log';
import { buildRunTranscript } from '../run/transcript';

const MAX_CACHED_ANSWERS = 200;

interface CachedAnswer {
  stamp: string;
  answer: string | null;
}

const cachedAnswers = new Map<string, CachedAnswer>();

function toLogStamp(run: RunRecord): string {
  const log = fs.statSync(run.logFile, { throwIfNoEntry: false });
  return JSON.stringify([log?.size ?? 0, log?.mtimeMs ?? 0, run.resultText, run.error]);
}

export function readLatestAnswer(run: RunRecord): string | null {
  const stamp = toLogStamp(run);
  const cached = cachedAnswers.get(run.logFile);
  if (cached?.stamp === stamp) return cached.answer;
  const answer = findLatestAnswer(run, buildRunTranscript(run.agent, readRunEvents(run)).items);
  if (cachedAnswers.size >= MAX_CACHED_ANSWERS) cachedAnswers.clear();
  cachedAnswers.set(run.logFile, { stamp, answer });
  return answer;
}
