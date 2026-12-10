import { isMatching, match } from 'ts-pattern';

import { checkHasFindings } from '../run/outcome';
import {
  checkHasRunEnded,
  checkHasRunFailed,
  getRunStatusLabel,
  getShownRunStatus,
} from '../run/status';
import type { RunRecord } from '../run/types';
import type { RoutineName } from './ids';
import type { ChainCondition, ChainedRoutine } from './types';

function findChainStart(routines: ChainedRoutine[], name: RoutineName): RoutineName {
  const parents = new Map(routines.map(routine => [routine.name, routine.startsAfter]));
  const visited = new Set<RoutineName>();
  let start = name;
  let parent = parents.get(start);
  while (parent !== undefined && parent !== null && parents.has(parent) && !visited.has(parent)) {
    visited.add(start);
    start = parent;
    parent = parents.get(start);
  }
  return start;
}

// From the first routine of the chain, each one before the routines that start after it. Empty
// when no routine starts after this one or before it.
export function listChain<T extends ChainedRoutine>(routines: T[], name: RoutineName): T[] {
  const chain: T[] = [];
  const visit = (current: RoutineName) => {
    const routine = routines.find(candidate => candidate.name === current);
    if (routine === undefined || chain.includes(routine)) return;
    chain.push(routine);
    for (const next of routines) if (next.startsAfter === current) visit(next.name);
  };
  visit(findChainStart(routines, name));
  return chain.length > 1 ? chain : [];
}

export function listNextRoutines<T extends ChainedRoutine>(chain: T[], name: RoutineName): T[] {
  return chain.filter(link => link.startsAfter === name);
}

// Each loop once, in the order its routines would start: [b, a] when a starts after b and b after a.
export function listChainLoops(routines: ChainedRoutine[]): RoutineName[][] {
  const parents = new Map(routines.map(routine => [routine.name, routine.startsAfter]));
  const looped = new Set<RoutineName>();
  const loops: RoutineName[][] = [];
  for (const routine of routines) {
    const path: RoutineName[] = [];
    let current: RoutineName | null | undefined = routine.name;
    while (current !== undefined && current !== null && !path.includes(current)) {
      if (looped.has(current)) break;
      path.push(current);
      current = parents.get(current);
    }
    if (current === undefined || current === null || looped.has(current)) continue;
    const loop = path.slice(path.indexOf(current)).toReversed();
    for (const name of loop) looped.add(name);
    loops.push(loop);
  }
  return loops;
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

interface ChainConditionLabelOptions {
  // The routine the run belongs to, or "it" where the routine is clear.
  subject?: string;
  hasApproval?: boolean;
}

export function getChainConditionLabel(
  condition: ChainCondition,
  { subject = 'it', hasApproval = false }: ChainConditionLabelOptions = {},
): string {
  const label = match(condition)
    .with('finishes', () => `when ${subject} finishes`)
    .with('succeeds', () => `when ${subject} succeeds`)
    .with('fails', () => `when ${subject} fails`)
    .with('has-findings', () => `when ${subject} has findings`)
    .exhaustive();
  return hasApproval ? `${label}, once you approve` : label;
}

interface ChainRunLink {
  lastRun: Pick<RunRecord, 'status' | 'replyPid'> | null;
}

export function formatChainRunsSummary(chain: ChainRunLink[]): string {
  const counts = new Map<string, number>();
  for (const { lastRun } of chain) {
    const label =
      lastRun === null
        ? 'not run yet'
        : getRunStatusLabel(getShownRunStatus(lastRun)).toLowerCase();
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => `${count} ${label}`).join(' · ');
}
