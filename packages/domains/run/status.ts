import { isMatching, match, P } from 'ts-pattern';

import { formatRelative, MINUTE_MS } from 'utils/date-time';

import type { RunRetry, UsageLimitWait } from '../transcript/types';
import type { RunRecord, RunStatus, RunTrigger } from './types';

// The scheduler, which ticks every 30 s, continues a run at its first tick after the reset.
const CONTINUE_GRACE_MS = MINUTE_MS;
const SOON_MS = 10_000;

export function getRunDurationMs(
  run: Pick<RunRecord, 'startedAt' | 'endedAt'>,
  now: number = Date.now(),
): number {
  const end = run.endedAt ? new Date(run.endedAt).getTime() : now;
  // A clock that ticks once a second can read a moment before a run that has just started.
  return Math.max(0, end - new Date(run.startedAt).getTime());
}

// A run that waits out a usage limit or for its next attempt has a runner that waits with it.
export function checkIsRunWaiting(run: Pick<RunRecord, 'status'>): boolean {
  return isMatching({ status: P.union('waiting', 'retrying') }, run);
}

// A run is active while its agent is at work, waits out a usage limit or a retry, or replies to a message.
export function checkIsRunActive(run: Pick<RunRecord, 'status' | 'replyPid'>): boolean {
  return isMatching({ status: 'running' }, run) || checkIsRunWaiting(run) || run.replyPid !== null;
}

// A replying run has ended too: a reply keeps the status and the end of the run.
export function checkHasRunEnded(run: Pick<RunRecord, 'status'>): boolean {
  return !isMatching({ status: 'running' }, run) && !checkIsRunWaiting(run);
}

export function checkHasRunFailed(run: Pick<RunRecord, 'status'>): boolean {
  return checkHasRunEnded(run) && !isMatching({ status: 'succeeded' }, run);
}

// A waiting run uses neither the Mac nor the plan, so it takes no slot.
export function checkIsRunAtWork(run: Pick<RunRecord, 'status' | 'replyPid'>): boolean {
  return checkIsRunActive(run) && !checkIsRunWaiting(run);
}

// Past its time, a waiting run continues as soon as a run at work finishes and frees a slot.
export function checkIsWaitingForSlot(
  wait: Pick<UsageLimitWait, 'continuesAt'>,
  now: number,
): boolean {
  return now - new Date(wait.continuesAt).getTime() > CONTINUE_GRACE_MS;
}

export function getWaitCountdownLabel(
  wait: Pick<UsageLimitWait, 'continuesAt'>,
  now: number,
): string {
  return new Date(wait.continuesAt).getTime() - now > SOON_MS
    ? `, ${formatRelative(wait.continuesAt, now)}`
    : '';
}

export function getShownRunStatus(run: Pick<RunRecord, 'status' | 'replyPid'>): RunStatus {
  return run.replyPid === null ? run.status : 'running';
}

export function getRunStatusLabel(status: RunStatus): string {
  return match(status)
    .with('running', () => 'Running')
    .with('waiting', () => 'Waiting for limit')
    .with('retrying', () => 'Retrying')
    .with('succeeded', () => 'Succeeded')
    .with('failed', () => 'Failed')
    .with('timed_out', () => 'Timed out')
    .with('aborted', () => 'Aborted')
    .exhaustive();
}

function getAttemptLabel({ attempt, attempts }: Pick<RunRetry, 'attempt' | 'attempts'>) {
  return `Attempt ${attempt} of ${attempts}`;
}

export function getRetryTitle(
  run: Pick<RunRecord, 'status'>,
  retry: Pick<RunRetry, 'attempt' | 'attempts'>,
): string {
  return match(run.status)
    .with(
      'retrying',
      () => `Attempt ${retry.attempt - 1} of ${retry.attempts} stopped with an error`,
    )
    .with('running', () => `${getAttemptLabel(retry)} is running`)
    .with('waiting', () => `${getAttemptLabel(retry)} is waiting for the limit to reset`)
    .otherwise(
      status => `${getRunStatusLabel(status)} on attempt ${retry.attempt} of ${retry.attempts}`,
    );
}

export function getTriggerLabel(trigger: RunTrigger): string {
  return match(trigger)
    .with('schedule', () => 'Scheduled')
    .with('manual', () => 'Manual')
    .with('catch_up', () => 'Catch-up')
    .with('webhook', () => 'Webhook')
    .with('poll', () => 'Poll')
    .with('chain', () => 'Chain')
    .exhaustive();
}

// A request or a polled item, which starts one run of its own.
export function checkIsWebhookTrigger(trigger: RunTrigger): boolean {
  return match(trigger)
    .with('webhook', 'poll', () => true)
    .otherwise(() => false);
}

export function checkIsScheduledTrigger(trigger: RunTrigger): boolean {
  return match(trigger)
    .with('schedule', 'catch_up', () => true)
    .otherwise(() => false);
}
