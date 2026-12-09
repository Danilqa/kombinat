import { isMatching, match, P } from 'ts-pattern';

import { checkMatchesSearch } from 'utils/search';

import type { AgentName } from '../agent/types';
import { routineNameSchema, type RoutineName } from '../routine/ids';
import type { MessageTiming } from '../transcript/types';
import { RETRY_DELAY_MINUTES, RUN_ID_WORDS, RUNS_PAGE_SIZE, TOKEN_USAGE_DAYS } from './constants';
import { runIdSchema, type RunId } from './ids';
import { runsCursorKeySchema, runsCursorSchema } from './schemas';
import type {
  BlockedAction,
  ChainCondition,
  RunMetrics,
  RunRecord,
  RunRetry,
  RunsCursor,
  RunsCursorKey,
  RunsPage,
  RunsPageQuery,
  RunStatus,
  RunStatusTone,
  RunTrigger,
  RunWorktree,
  TokenCounts,
  TokenUsage,
  UsageLimitWait,
  WorktreeBaseStep,
  WorktreeChanges,
} from './types';

const tokenFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const shareFormatter = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 });

const NOTHING_TO_REPORT = /^[\s#*_>`-]*(no|nothing)\b/i;

// The scheduler, which ticks every 30 s, continues a run at its first tick after the reset.
const CONTINUE_GRACE_MS = 60_000;

function toRunIdStamp(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${time}-${pad(now.getDate())}${pad(now.getMonth() + 1)}${now.getFullYear()}`;
}

function toRunId(word: string, round: number, stamp: string): RunId {
  return runIdSchema.parse(`${word}${round === 1 ? '' : String(round)}-${stamp}`);
}

function findFreeRunIdWord(
  checkIsFree: (word: string) => boolean,
  random: () => number,
): string | undefined {
  const first = RUN_ID_WORDS[Math.floor(random() * RUN_ID_WORDS.length)];
  if (first !== undefined && checkIsFree(first)) return first;
  const free = RUN_ID_WORDS.filter(checkIsFree);
  return free[Math.floor(random() * free.length)];
}

export function createRunId(
  now = new Date(),
  checkIsTaken: (id: RunId) => boolean = () => false,
  random: () => number = Math.random,
): RunId {
  const stamp = toRunIdStamp(now);
  for (let round = 1; ; round += 1) {
    const word = findFreeRunIdWord(
      candidate => !checkIsTaken(toRunId(candidate, round, stamp)),
      random,
    );
    if (word !== undefined) return toRunId(word, round, stamp);
  }
}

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

// Agents that found nothing tend to say so first, such as "No open incidents.".
export function checkHasNothingToReport(resultText: string | null): boolean {
  return resultText === null || resultText.trim() === '' || NOTHING_TO_REPORT.test(resultText);
}

// A run that was blocked from an action did less than it was asked to, whatever its status says.
export function checkHasFindings(
  run: Pick<RunRecord, 'status' | 'resultText' | 'blockedActions'>,
): boolean {
  return (
    isMatching({ status: 'succeeded' }, run) &&
    run.blockedActions.length === 0 &&
    !checkHasNothingToReport(run.resultText)
  );
}

export function checkMeetsChainCondition(
  run: Pick<RunRecord, 'status' | 'resultText' | 'blockedActions'>,
  condition: ChainCondition,
): boolean {
  return match(condition)
    .with('finishes', () => checkHasRunEnded(run))
    .with('succeeds', () => isMatching({ status: 'succeeded' }, run))
    .with('fails', () => checkHasRunEnded(run) && !isMatching({ status: 'succeeded' }, run))
    .with('has-findings', () => checkHasFindings(run))
    .exhaustive();
}

// The subject is the routine the run belongs to, or "it" where the routine is clear.
export function getChainConditionLabel(condition: ChainCondition, subject = 'it'): string {
  return match(condition)
    .with('finishes', () => `when ${subject} finishes`)
    .with('succeeds', () => `when ${subject} succeeds`)
    .with('fails', () => `when ${subject} fails`)
    .with('has-findings', () => `when ${subject} has findings`)
    .exhaustive();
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

// Only an agent that resumes sessions gives a run a resume command, and it needs the session.
export function checkCanContinueRun(run: Pick<RunRecord, 'resumeCommand'>): boolean {
  return run.resumeCommand !== null;
}

// Claude takes messages on its input as it works. Codex reads its prompt once, so a message waits for
// the run to end, and a command has no session to continue.
export function getActiveRunMessageTiming(
  agent: AgentName,
  requested: MessageTiming,
): MessageTiming | null {
  return match(agent)
    .with('claude', () => requested)
    .with('codex', (): MessageTiming => 'after_run')
    .with('command', () => null)
    .exhaustive();
}

// An active run has no session yet until its agent starts, but it takes messages all the same.
export function checkCanMessageRun(
  run: Pick<RunRecord, 'agent' | 'status' | 'replyPid' | 'resumeCommand'>,
): boolean {
  return checkIsRunActive(run)
    ? getActiveRunMessageTiming(run.agent, 'while_working') !== null
    : checkCanContinueRun(run);
}

export function getBlockedLabel(count: number): string {
  return `${count} blocked`;
}

const toBlockedKey = ({ tool, preview }: BlockedAction) => `${tool}\n${preview}`;

// An agent that tries the same action twice, in one process or in two, was still blocked from one thing.
export function mergeBlockedActions(
  before: BlockedAction[],
  after: BlockedAction[],
): BlockedAction[] {
  const seen = new Set<string>();
  return [...before, ...after].filter(action => {
    const key = toBlockedKey(action);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function listBlockedRules(actions: BlockedAction[]): string[] {
  return [...new Set(actions.flatMap(action => action.rules))];
}

export function buildAllowMessage(rules: string[]): string {
  return `These are allowed now: ${rules.join(', ')}. Try the actions that were blocked again, then finish the task.`;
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

export function getRunStatusTone(status: RunStatus): RunStatusTone {
  return match(status)
    .with('running', () => 'warning' as const)
    .with('waiting', 'retrying', () => 'info' as const)
    .with('succeeded', () => 'positive' as const)
    .with('failed', 'timed_out', () => 'negative' as const)
    .with('aborted', () => 'ghost' as const)
    .exhaustive();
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

export function getAttemptLabel({ attempt, attempts }: Pick<RunRetry, 'attempt' | 'attempts'>) {
  return `Attempt ${attempt} of ${attempts}`;
}

export function getWorktreeBranch(routine: RoutineName, id: RunId): string {
  return `kombinat/${routine}-${id}`;
}

const countFiles = (count: number) => `${count} ${count === 1 ? 'file' : 'files'}`;
const countCommits = (count: number) => `${count} ${count === 1 ? 'commit' : 'commits'}`;

export function getWorktreeChangesLabel({ fileCount, commits, uncommitted }: WorktreeChanges) {
  if (fileCount === 0)
    return commits === 0 ? 'No changes' : `No changes in ${countCommits(commits)}`;
  const changed = `${countFiles(fileCount)} changed`;
  if (commits === 0) return `${changed}, not committed`;
  const committed = `${changed} in ${countCommits(commits)}`;
  return uncommitted === 0 ? committed : `${committed}, ${uncommitted} not committed`;
}

// The folder of the routine's cwd in the checkout, which outlives the worktree.
export function getCheckoutCwd({ checkout, path, cwd }: RunWorktree): string {
  return `${checkout}${cwd.slice(path.length)}`;
}

// A new worktree starts from the base, so a change reaches later runs only once the base has it.
export function getWorktreeBaseStep({ base, baseCommit }: RunWorktree): WorktreeBaseStep {
  if (base === baseCommit.slice(0, 7)) return { verb: 'commit', branch: null };
  return { verb: base.startsWith('origin/') ? 'push' : 'commit', branch: base };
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

function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function compareRunsByNewest(a: RunsCursorKey, b: RunsCursorKey): number {
  return (
    compareText(b.startedAt, a.startedAt) ||
    compareText(b.routine, a.routine) ||
    compareText(b.id, a.id)
  );
}

export function encodeRunsCursor({ startedAt, routine, id }: RunsCursorKey): RunsCursor {
  return runsCursorSchema.parse(JSON.stringify({ startedAt, routine, id }));
}

export function decodeRunsCursor(cursor: string): RunsCursorKey | null {
  try {
    const key = runsCursorKeySchema.safeParse(JSON.parse(cursor));
    return key.success ? key.data : null;
  } catch {
    return null;
  }
}

export function parseRunsPageQuery(params: URLSearchParams): RunsPageQuery | null {
  const routine = params.get('routine');
  const cursor = params.get('cursor');
  const search = params.get('q')?.trim() ?? '';
  const cursorKey = cursor === null ? null : decodeRunsCursor(cursor);
  if (cursor !== null && cursorKey === null) return null;
  return {
    routine: routine === null ? null : routineNameSchema.parse(routine),
    cursor: cursorKey,
    search: search === '' ? null : search,
  };
}

export function filterRuns(runs: RunRecord[], search: string | null): RunRecord[] {
  if (search === null) return runs;
  return runs.filter(run =>
    checkMatchesSearch(search, [
      run.routine,
      run.id,
      getRunStatusLabel(run.status),
      getTriggerLabel(run.trigger),
      run.agent,
      run.model,
      run.resultText,
      run.error,
    ]),
  );
}

export function paginateRuns(
  newestFirstRuns: RunRecord[],
  cursor: RunsCursorKey | null,
  pageSize = RUNS_PAGE_SIZE,
): RunsPage {
  const start =
    cursor === null ? 0 : newestFirstRuns.findIndex(run => compareRunsByNewest(run, cursor) > 0);
  const page = start === -1 ? [] : newestFirstRuns.slice(start, start + pageSize);
  const last = page.at(-1);
  const hasMore = start !== -1 && start + pageSize < newestFirstRuns.length;
  return {
    runs: page,
    nextCursor: hasMore && last !== undefined ? encodeRunsCursor(last) : null,
    total: newestFirstRuns.length,
  };
}

// The newest run of each routine stays, so its last outcome never disappears.
export function findExpiredRuns(runs: RunRecord[], retentionDays: number, now: Date): RunRecord[] {
  const cutoff = now.getTime() - retentionDays * 86_400_000;
  const newest = new Map<RoutineName, RunRecord>();
  for (const run of runs) {
    const current = newest.get(run.routine);
    if (current === undefined || compareRunsByNewest(run, current) < 0)
      newest.set(run.routine, run);
  }
  return runs.filter(
    run =>
      !checkIsRunActive(run) &&
      new Date(run.startedAt).getTime() < cutoff &&
      newest.get(run.routine) !== run,
  );
}

export function formatTokens(tokens: number): string {
  return tokenFormatter.format(tokens);
}

const metricFormatter = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export function formatMetric(value: number): string {
  return metricFormatter.format(value);
}

function formatMetricWord(word: string, index: number): string {
  if (/^[A-Z\d]{2,}s?$/.test(word)) return word;
  const lower = word.toLowerCase();
  return index === 0 ? `${lower.charAt(0).toUpperCase()}${lower.slice(1)}` : lower;
}

export function getMetricLabel(name: string): string {
  return name
    .replaceAll('_', ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z]{2,})/g, '$1 $2')
    .split(' ')
    .filter(word => word !== '')
    .map(formatMetricWord)
    .join(' ');
}

export function getMetricsLabel(metrics: RunMetrics): string {
  return Object.entries(metrics)
    .map(([name, value]) => `${getMetricLabel(name)} ${formatMetric(value)}`)
    .join(' · ');
}

export function formatTokenShare(share: number): string {
  return share > 0 && share < 0.01 ? '<1%' : shareFormatter.format(share);
}

const TOKEN_UNITS: Record<string, number> = { '': 1, k: 1e3, m: 1e6, b: 1e9 };

// Reads a count of tokens such as 3000000, 500k, 2M or 1.5m. null for anything else.
export function parseTokenCount(value: string): number | null {
  const found = /^(?<amount>\d+(?:\.\d+)?)\s*(?<unit>[kmb]?)$/i.exec(value.trim());
  const scale = TOKEN_UNITS[found?.groups?.['unit']?.toLowerCase() ?? ''];
  if (found?.groups === undefined || scale === undefined) return null;
  const count = Math.round(Number(found.groups['amount']) * scale);
  return count > 0 ? count : null;
}

const exactTokenFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const fullTokenFormatter = new Intl.NumberFormat('en');

// A limit reads short, as 2M or 1.25M, unless that would round it.
export function formatTokenLimit(tokens: number): string {
  const short = exactTokenFormatter.format(tokens);
  return parseTokenCount(short) === tokens ? short : fullTokenFormatter.format(tokens);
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

export function getTokenTotal(counts: TokenCounts): number {
  return counts.input + counts.output + counts.cacheWrite + counts.cacheRead;
}

export function addTokenCounts(
  before: TokenCounts | null,
  after: TokenCounts | null,
): TokenCounts | null {
  if (before === null || after === null) return before ?? after;
  return {
    input: before.input + after.input,
    output: before.output + after.output,
    cacheWrite: before.cacheWrite + after.cacheWrite,
    cacheRead: before.cacheRead + after.cacheRead,
  };
}

export function toLocalDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getTokenUsageStart(now: Date, days = TOKEN_USAGE_DAYS): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
}

// Today and the days before it, oldest first, in the local time zone.
export function getTokenUsageDates(now: Date, days = TOKEN_USAGE_DAYS): string[] {
  const start = getTokenUsageStart(now, days);
  return Array.from({ length: days }, (_, index) =>
    toLocalDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)),
  );
}

export function parseLocalDate(date: string): Date {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

type RoutineTokens = Omit<TokenUsage, 'share'>;

function sumRoutineTokens(runs: RunRecord[], dates: string[]): RoutineTokens | null {
  const dayIndexes = new Map(dates.map((date, index) => [date, index]));
  const totals = dates.map(() => 0);
  let counts: TokenCounts | null = null;
  let runCount = 0;
  for (const run of runs) {
    const dayIndex = dayIndexes.get(toLocalDate(new Date(run.startedAt)));
    if (run.tokens === null || dayIndex === undefined) continue;
    counts = addTokenCounts(counts, run.tokens);
    runCount += 1;
    totals[dayIndex] = (totals[dayIndex] ?? 0) + getTokenTotal(run.tokens);
  }
  if (counts === null) return null;
  return {
    runs: runCount,
    counts,
    days: dates.map((date, index) => ({ date, total: totals[index] ?? 0 })),
  };
}

// The runs of each routine that started in the last days and reported tokens, and each one's share of all.
export function buildTokenUsages(runsByRoutine: RunRecord[][], now: Date): (TokenUsage | null)[] {
  const dates = getTokenUsageDates(now);
  const usages = runsByRoutine.map(runs => sumRoutineTokens(runs, dates));
  const allTotal = usages.reduce(
    (sum, usage) => sum + (usage === null ? 0 : getTokenTotal(usage.counts)),
    0,
  );
  return usages.map(usage =>
    usage === null
      ? null
      : { ...usage, share: allTotal === 0 ? 0 : getTokenTotal(usage.counts) / allTotal },
  );
}
