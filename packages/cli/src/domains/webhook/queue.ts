import fs from 'node:fs';
import path from 'node:path';

import { routineNameSchema, type RoutineName } from 'domains/routine/ids';
import type { RunId } from 'domains/run/ids';
import { webhookCallSourceSchema } from 'domains/webhook/schemas';
import type { QueuedWebhook, WebhookCallSource } from 'domains/webhook/types';

import { config } from '../../config';
import { getQueuedWebhookRunId, getWebhookQueueDir, toQueuedWebhookEntry } from '../run/storage';

export const WEBHOOK_QUEUE_LIMIT = 100;
const PREVIEW_CHARS = 2000;

let lastQueuedAt = 0;

export interface WebhookRun {
  runId: RunId;
  payload: string;
  conversation: string | null;
  source: WebhookCallSource;
}

type QueueDetail = 'conversation' | 'source';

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

function getDetailFile(routine: RoutineName, entry: string, detail: QueueDetail): string {
  return path.join(getWebhookQueueDir(routine), `${entry.slice(0, -'.payload'.length)}.${detail}`);
}

function readConversation(routine: RoutineName, entry: string): string | null {
  const file = getDetailFile(routine, entry, 'conversation');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

// Older daemons wrote no source, and all they queued came by request.
function readSource(routine: RoutineName, entry: string): WebhookCallSource {
  const file = getDetailFile(routine, entry, 'source');
  return fs.existsSync(file)
    ? webhookCallSourceSchema.parse(fs.readFileSync(file, 'utf8'))
    : 'request';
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
    fs.writeFileSync(getDetailFile(routine, entry, 'conversation'), webhook.conversation);
  }
  fs.writeFileSync(getDetailFile(routine, entry, 'source'), webhook.source);
  fs.writeFileSync(path.join(dir, entry), webhook.payload);
  return true;
}

export function takeQueuedWebhook(routine: RoutineName): WebhookRun | null {
  const [oldest] = listQueueFiles(routine);
  if (oldest === undefined) return null;
  const file = path.join(getWebhookQueueDir(routine), oldest);
  const payload = fs.readFileSync(file, 'utf8');
  const conversation = readConversation(routine, oldest);
  const source = readSource(routine, oldest);
  fs.rmSync(file);
  fs.rmSync(getDetailFile(routine, oldest, 'conversation'), { force: true });
  fs.rmSync(getDetailFile(routine, oldest, 'source'), { force: true });
  return { runId: getQueuedWebhookRunId(oldest), payload, conversation, source };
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
