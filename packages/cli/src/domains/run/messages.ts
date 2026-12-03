import fs from 'node:fs';
import path from 'node:path';

import { z } from 'zod';

import type { RunRecord } from 'domains/run/types';
import { messageSourceSchema, messageTimingSchema } from 'domains/transcript/schemas';
import type { MessageTiming } from 'domains/transcript/types';

import { readJsonFile, writeJsonFile } from '../../utils/json';
import { getRunsDir } from './storage';

const queuedMessageSchema = z.object({
  text: z.string(),
  source: messageSourceSchema,
  timing: messageTimingSchema,
  sentAt: z.string(),
});
export type QueuedMessage = z.infer<typeof queuedMessageSchema>;

type RunKey = Pick<RunRecord, 'routine' | 'id'>;

interface QueuedFile {
  file: string;
  message: QueuedMessage;
}

let queuedCount = 0;

// One file per message: the daemon adds them while the runner takes them, and neither rewrites a file of the other.
function getMessagesDir(run: RunKey): string {
  return path.join(getRunsDir(run.routine), `${run.id}.messages`);
}

export function queueMessage(
  run: RunKey,
  message: Omit<QueuedMessage, 'sentAt'>,
  now: Date = new Date(),
): void {
  queuedCount += 1;
  // The names sort in the order the messages came.
  const name = `${String(now.getTime()).padStart(15, '0')}-${String(queuedCount).padStart(9, '0')}.json`;
  writeJsonFile(path.join(getMessagesDir(run), name), { ...message, sentAt: now.toISOString() });
}

function readQueuedFiles(run: RunKey): QueuedFile[] {
  const dir = getMessagesDir(run);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(entry => entry.endsWith('.json'))
    .sort()
    .flatMap(entry => {
      const file = path.join(dir, entry);
      const message = readJsonFile(file, queuedMessageSchema);
      return message === null ? [] : [{ file, message }];
    });
}

export function listQueuedMessages(run: RunKey): QueuedMessage[] {
  return readQueuedFiles(run).map(({ message }) => message);
}

// Without a timing, it takes them all.
export function takeQueuedMessages(
  run: RunKey,
  timing: MessageTiming | null = null,
): QueuedMessage[] {
  return readQueuedFiles(run)
    .filter(({ message }) => timing === null || message.timing === timing)
    .map(({ file, message }) => {
      fs.rmSync(file, { force: true });
      return message;
    });
}

export function deleteQueuedMessages(run: RunKey): void {
  fs.rmSync(getMessagesDir(run), { recursive: true, force: true });
}
