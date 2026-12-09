import { isMatching, match } from 'ts-pattern';

import { checkHasRunEnded, checkHasRunFailed } from './status';
import type { ChainCondition, RunRecord } from './types';

const NOTHING_TO_REPORT = /^[\s#*_>`-]*(no|nothing)\b/i;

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
    .with('fails', () => checkHasRunFailed(run))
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
