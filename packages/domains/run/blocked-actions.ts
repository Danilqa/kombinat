import { toApiError, type ApiError } from 'utils/response';

import type { RoutineName } from '../routine/ids';
import { checkCanContinueRun, getNoSessionError } from './messages';
import type { BlockedAction, RunRecord } from './types';

export interface AllowFacts {
  routine: RoutineName;
  run: Pick<RunRecord, 'agent' | 'blockedActions' | 'resumeCommand'>;
  checkIsRoutineRunning: () => boolean;
}

export interface AllowedActions {
  rules: string[];
  message: string;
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

export function decideAllowBlockedActions(facts: AllowFacts): ApiError | AllowedActions {
  const { run } = facts;
  const rules = listBlockedRules(run.blockedActions);
  if (rules.length === 0) return toApiError(409, 'This run has no blocked actions to allow');
  if (!checkCanContinueRun(run)) return getNoSessionError(run.agent);
  if (facts.checkIsRoutineRunning()) {
    return toApiError(409, `${facts.routine} is running, try again once it is done`);
  }
  return { rules, message: buildAllowMessage(rules) };
}
