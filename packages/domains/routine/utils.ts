import { match } from 'ts-pattern';

import { describeCron, parseCron } from 'utils/cron';
import { toApiError, type ApiError } from 'utils/response';
import { getRoutePath } from 'utils/route';

import { checkHasAccount } from '../agent/utils';
import type { DaemonStatus } from '../daemon/types';
import { checkHasSeveralAccounts } from '../daemon/utils';
import { RETRY_DELAY_MINUTES } from '../run/constants';
import type { RunId } from '../run/ids';
import { formatTokenLimit } from '../run/tokens';
import { ALL_GROUPS, NO_GROUP } from './constants';
import type { RoutineName } from './ids';
import { ROUTINE_ROUTES } from './routes';
import type { MemoryChange, RoutineMemory, RoutineSummary } from './types';

type WebhookSettings = Pick<RoutineSummary, 'webhook' | 'poll'>;

interface ChangedLines {
  added: number;
  removed: number;
}

// A routine that polls has a queue and a call log too, though no request reaches it.
export function checkHasWebhookOrPoll(routine: WebhookSettings): boolean {
  return routine.webhook || routine.poll !== null;
}

export function getWebhookPath(routine: RoutineName): string {
  return getRoutePath(ROUTINE_ROUTES.receiveWebhook, { name: routine });
}

export function getUnknownRoutineError(routine: RoutineName): ApiError {
  return toApiError(404, `Unknown routine ${routine}`);
}

export function getDisabledRoutineError(routine: RoutineName): ApiError {
  return toApiError(409, `${routine} is disabled, set enabled: true in its frontmatter`);
}

export function getRoutineExistsError(routine: RoutineName): ApiError {
  return toApiError(409, `A routine named ${routine} already exists. Choose another name`);
}

export function getWebhookOrPollLabel(
  routine: Pick<RoutineSummary, 'webhook' | 'schedule'>,
): string {
  if (routine.webhook) return routine.schedule ? 'Also runs on webhook' : 'Runs on webhook';
  return routine.schedule ? 'Also polls for new items' : 'Polls for new items';
}

export function checkShowsAccount(
  routine: Pick<RoutineSummary, 'agent' | 'account'>,
  status: Pick<DaemonStatus, 'accounts'> | undefined,
): boolean {
  return (
    checkHasAccount(routine.agent) &&
    (routine.account !== null || (status !== undefined && checkHasSeveralAccounts(status)))
  );
}

export function listGroups(routines: Pick<RoutineSummary, 'group'>[]): string[] {
  const groups = routines.flatMap(({ group }) => (group === null ? [] : [group]));
  return [...new Set(groups)].toSorted((a, b) => a.localeCompare(b));
}

export function listGroupRoutines<Routine extends Pick<RoutineSummary, 'group'>>(
  routines: Routine[],
  group: string,
): Routine[] {
  return match(group)
    .with(ALL_GROUPS, () => routines)
    .with(NO_GROUP, () => routines.filter(routine => routine.group === null))
    .otherwise(() => routines.filter(routine => routine.group === group));
}

export function getGroupLabel(group: string): string {
  const words = group.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function getMemoryChangeVerb(memory: RoutineMemory): string {
  return memory.text === '' ? 'Cleared' : 'Updated';
}

export function getMemoryAuthorLabel(change: MemoryChange, lastRunId: RunId | null): string {
  return match(change.by)
    .with('user', () => 'you')
    .with('run', () => (change.runId === lastRunId ? 'the last run' : 'an earlier run'))
    .exhaustive();
}

function toLines(text: string): string[] {
  return text.split('\n').filter(line => line.trim() !== '');
}

function countNewLines(text: string, comparedTo: string): number {
  const old = new Map<string, number>();
  for (const line of toLines(comparedTo)) old.set(line, (old.get(line) ?? 0) + 1);
  let count = 0;
  for (const line of toLines(text)) {
    const left = old.get(line) ?? 0;
    if (left === 0) count += 1;
    else old.set(line, left - 1);
  }
  return count;
}

// Blank lines do not count, and a moved line counts as kept.
export function countChangedLines(before: string, after: string): ChangedLines {
  return { added: countNewLines(after, before), removed: countNewLines(before, after) };
}

export function getScheduleLabel(schedule: string | null): string {
  return schedule === null ? 'Manual' : describeCron(schedule);
}

// A schedule as a routine file writes it: a cron, or manual. null when it is neither.
export function describeScheduleValue(schedule: string): string | null {
  const value = schedule.trim();
  if (value === 'manual') return getScheduleLabel(null);
  try {
    parseCron(value);
  } catch {
    return null;
  }
  return getScheduleLabel(value);
}

export function getScheduleValueError(schedule: string): string | null {
  return describeScheduleValue(schedule) === null
    ? `${schedule} is not a cron schedule or manual`
    : null;
}

export function getRetriesLabel(retries: number): string {
  // Keeps the number and its unit on one line.
  return `${retries} after an error, ${RETRY_DELAY_MINUTES}\u00a0min apart`;
}

export function getRunCountLabel(runs: number, maxParallel: number): string {
  const pace = match(maxParallel)
    .with(1, () => 'one after another')
    .when(
      count => count >= runs,
      () => 'all at once',
    )
    .otherwise(count => `${count} at once`);
  return `${runs} each time, ${pace}`;
}

export function getQueuedRunsLabel(count: number): string {
  return `${count} ${count === 1 ? 'run' : 'runs'} queued`;
}

export function getQueuedRunsPaceLabel(maxParallel: number): string {
  return maxParallel === 1
    ? 'They start one after another, as each run ends.'
    : `They start as runs end, up to ${maxParallel} at once.`;
}

export function getBudgetLabel(
  maxBudgetUsd: number | null,
  maxBudgetTokens: number | null,
): string | null {
  const limits = [
    ...(maxBudgetUsd === null ? [] : [`$${maxBudgetUsd.toFixed(2)}`]),
    ...(maxBudgetTokens === null ? [] : [`${formatTokenLimit(maxBudgetTokens)} tokens`]),
  ];
  return limits.length === 0 ? null : limits.join(' or ');
}
