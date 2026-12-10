import fs from 'node:fs';

import { findLastReplyError, findLatestAnswer } from 'domains/approval/answer';
import type { RunRecord } from 'domains/run/types';

import { readRunEvents } from '../run/event-log';
import { buildRunTranscript } from '../run/transcript';

const MAX_CACHED_ANSWERS = 200;

export interface ReviewedAnswer {
  answer: string | null;
  replyError: string | null;
}

interface CachedAnswer extends ReviewedAnswer {
  stamp: string;
}

const cachedAnswers = new Map<string, CachedAnswer>();

function toLogStamp(run: RunRecord): string {
  const log = fs.statSync(run.logFile, { throwIfNoEntry: false });
  return JSON.stringify([log?.size ?? 0, log?.mtimeMs ?? 0, run.resultText, run.error]);
}

export function readReviewedAnswer(run: RunRecord): ReviewedAnswer {
  const stamp = toLogStamp(run);
  const cached = cachedAnswers.get(run.logFile);
  if (cached?.stamp === stamp) return { answer: cached.answer, replyError: cached.replyError };
  const { items } = buildRunTranscript(run.agent, readRunEvents(run));
  const reviewed = { answer: findLatestAnswer(run, items), replyError: findLastReplyError(items) };
  if (cachedAnswers.size >= MAX_CACHED_ANSWERS) cachedAnswers.clear();
  cachedAnswers.set(run.logFile, { stamp, ...reviewed });
  return reviewed;
}
