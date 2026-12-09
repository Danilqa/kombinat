import { isMatching, P } from 'ts-pattern';

import { RETRY_DELAY_MINUTES } from 'domains/run/constants';
import { formatTokenLimit, getTokenTotal } from 'domains/run/tokens';
import type { RunRecord, TokenCounts } from 'domains/run/types';
import type { RunRetry } from 'domains/transcript/types';
import { MINUTE_MS } from 'utils/date-time';

export const RETRY_TEXT =
  'Your last attempt stopped with an error. Continue the task from where you stopped.';

export interface AttemptEnd {
  outcome: Partial<RunRecord>;
  // false for a stop that would come again, such as a missing cwd, a budget or a usage limit.
  canRetry: boolean;
}

interface RetryPlan {
  attempt: number;
  retries: number;
  error: string;
  continuesSession: boolean;
}

// Each agent process counts only its own spend, so the next attempt gets what the run has left.
export function getBudgetLeft(maxBudgetUsd: number | null, costUsd: number | null): number | null {
  return maxBudgetUsd === null ? null : maxBudgetUsd - (costUsd ?? 0);
}

export function spendTokens(left: number | null, tokens: TokenCounts | null): number | null {
  return left === null || tokens === null ? left : left - getTokenTotal(tokens);
}

export function getTokenBudgetError(maxBudgetTokens: number): string {
  return `Reached the budget of ${formatTokenLimit(maxBudgetTokens)} tokens. Raise maxBudgetTokens in the routine to give its runs more.`;
}

export function checkShouldRetry(
  end: AttemptEnd,
  attempt: number,
  retries: number,
  budgetLeft: number | null,
  tokensLeft: number | null,
): boolean {
  return (
    end.canRetry &&
    attempt <= retries &&
    (budgetLeft === null || budgetLeft > 0) &&
    (tokensLeft === null || tokensLeft > 0) &&
    isMatching({ status: P.union('failed', 'timed_out') }, end.outcome)
  );
}

export function planRetry(plan: RetryPlan, now: Date = new Date()): RunRetry {
  return {
    attempt: plan.attempt + 1,
    attempts: plan.retries + 1,
    error: plan.error,
    stoppedAt: now.toISOString(),
    continuesAt: new Date(now.getTime() + RETRY_DELAY_MINUTES * MINUTE_MS).toISOString(),
    continuesSession: plan.continuesSession,
  };
}
