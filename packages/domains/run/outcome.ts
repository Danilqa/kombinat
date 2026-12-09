import { isMatching } from 'ts-pattern';

import type { RunOutcome, RunRecord } from './types';

type ClassifiedRun = Pick<RunRecord, 'status' | 'resultText' | 'blockedActions'>;

const NOTHING_TO_REPORT = /^[\s#*_>`-]*(no|nothing)\b/i;

// Agents that found nothing tend to say so first, such as "No open incidents.".
export function checkHasNothingToReport(resultText: string | null): boolean {
  return resultText === null || resultText.trim() === '' || NOTHING_TO_REPORT.test(resultText);
}

// A run that was blocked from an action did less than it was asked to, whatever its status says.
export function classifyRunOutcome(run: ClassifiedRun): RunOutcome {
  const isClean = isMatching({ status: 'succeeded' }, run) && run.blockedActions.length === 0;
  if (!isClean) return 'needs_look';
  return checkHasNothingToReport(run.resultText) ? 'quiet' : 'findings';
}

export function getRunSummary(run: Pick<RunRecord, 'error' | 'resultText'>): string {
  const text = run.error ?? run.resultText ?? '';
  const line = text.split('\n').find(candidate => candidate.trim() !== '') ?? '';
  return line.replace(/^\s*#+\s*/, '').trim();
}

export function checkHasFindings(run: ClassifiedRun): boolean {
  return isMatching('findings', classifyRunOutcome(run));
}
