import type { BlockedAction } from './types';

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
