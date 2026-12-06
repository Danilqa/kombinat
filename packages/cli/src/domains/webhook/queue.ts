import fs from 'node:fs';
import path from 'node:path';

import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import type { QueuedWebhook } from 'domains/webhook/types';

import { config } from '../../config';
import { getQueuedWebhookRunId, getWebhookQueueDir, toQueuedWebhookEntry } from '../run/storage';

export const WEBHOOK_QUEUE_LIMIT = 100;
const PREVIEW_CHARS = 2000;

let lastQueuedAt = 0;

export interface WebhookRun {
  runId: RunId;
  payload: string;
  conversation: string | null;
}

function listQueueFiles(routine: RoutineName): string[] {
  const dir = getWebhookQueueDir(routine);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(entry => entry.endsWith('.payload'))
    .sort();
}

export function countQueuedWebhooks(routine: RoutineName): number {
  return listQueueFiles(routine).length;
}

function getConversationFile(routine: RoutineName, entry: string): string {
  return path.join(
    getWebhookQueueDir(routine),
    `${entry.slice(0, -'.payload'.length)}.conversation`,
  );
}

function readConversation(routine: RoutineName, entry: string): string | null {
  const file = getConversationFile(routine, entry);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

export function enqueueWebhook(routine: RoutineName, webhook: WebhookRun): boolean {
  if (countQueuedWebhooks(routine) >= WEBHOOK_QUEUE_LIMIT) return false;
  const dir = getWebhookQueueDir(routine);
  fs.mkdirSync(dir, { recursive: true });
  // Keeps the order of webhooks that arrive in the same millisecond.
  lastQueuedAt = Math.max(Date.now(), lastQueuedAt + 1);
  const entry = toQueuedWebhookEntry(lastQueuedAt, webhook.runId);
  // Before the payload, since a webhook is queued once its payload file exists.
  if (webhook.conversation !== null) {
    fs.writeFileSync(getConversationFile(routine, entry), webhook.conversation);
  }
  fs.writeFileSync(path.join(dir, entry), webhook.payload);
  return true;
}

export function takeQueuedWebhook(routine: RoutineName): WebhookRun | null {
  const [oldest] = listQueueFiles(routine);
  if (oldest === undefined) return null;
  const file = path.join(getWebhookQueueDir(routine), oldest);
  const payload = fs.readFileSync(file, 'utf8');
  const conversation = readConversation(routine, oldest);
  fs.rmSync(file);
  fs.rmSync(getConversationFile(routine, oldest), { force: true });
  return { runId: getQueuedWebhookRunId(oldest), payload, conversation };
}

export function findQueuedConversation(routine: RoutineName, conversation: string): RunId | null {
  const entry = listQueueFiles(routine).find(
    candidate => readConversation(routine, candidate) === conversation,
  );
  return entry === undefined ? null : getQueuedWebhookRunId(entry);
}

export function listQueuedWebhooks(routine: RoutineName): QueuedWebhook[] {
  return listQueueFiles(routine).map(entry => {
    const file = path.join(getWebhookQueueDir(routine), entry);
    return {
      runId: getQueuedWebhookRunId(entry),
      queuedAt: new Date(Number(entry.slice(0, entry.indexOf('-')))).toISOString(),
      bytes: fs.statSync(file).size,
      preview: fs.readFileSync(file, 'utf8').slice(0, PREVIEW_CHARS),
    };
  });
}

export function listQueuedRoutines(): RoutineName[] {
  const root = path.join(config.stateDir, 'queue');
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .map(entry => routineNameSchema.parse(entry))
    .filter(routine => countQueuedWebhooks(routine) > 0);
}
