import { match } from 'ts-pattern';

import { DAY_MS } from 'utils/date-time';

import type { RoutineName } from '../routine/ids';
import type { WebhookCall, WebhookCallOutcome } from './types';

export function getWebhookPath(routine: RoutineName): string {
  return `/api/routines/${encodeURIComponent(routine)}/webhook`;
}

export function getPollIntervalLabel(minutes: number): string {
  return minutes === 1 ? 'Every minute' : `Every ${minutes} minutes`;
}

export function getQueuePositionLabel(index: number): string {
  return index === 0 ? 'Next' : `#${index + 1}`;
}

export function getWebhookCallOutcomeLabel(outcome: WebhookCallOutcome): string {
  return match(outcome)
    .with('started', () => 'Started a run')
    .with('continued', () => 'Continued a run')
    .with('queued', () => 'Queued')
    .with('ignored', () => 'Ignored by the gate')
    .with('rejected', () => 'Rejected by the gate')
    .with('timed_out', () => 'Gate timed out')
    .with('disabled', () => 'Routine disabled')
    .with('queue_full', () => 'Queue full')
    .exhaustive();
}

// A polled item got no answer, so it has no status to show.
export function getWebhookCallStatusLabel(call: Pick<WebhookCall, 'source' | 'status'>): string {
  return match(call.source)
    .with('poll', () => 'Polled')
    .with('request', () => String(call.status))
    .exhaustive();
}

export function findExpiredWebhookCalls<T extends Pick<WebhookCall, 'receivedAt'>>(
  calls: T[],
  retentionDays: number,
  now: Date,
): T[] {
  const cutoff = now.getTime() - retentionDays * DAY_MS;
  return calls.filter(call => new Date(call.receivedAt).getTime() < cutoff);
}
