import { isMatching, match } from 'ts-pattern';

import { describeCron, parseCron } from 'utils/cron';

import type { AgentName } from '../agent/types';
import type { RunId } from '../run/ids';
import type { RunRecord } from '../run/types';
import {
  checkIsRunActive,
  compareRunsByNewest,
  getRunStatusLabel,
  getShownRunStatus,
} from '../run/utils';
import type { RoutineName } from './ids';
import type {
  ChainedRoutine,
  Flow,
  FlowCard,
  FlowCardState,
  MemoryChange,
  RoutineMemory,
  RoutineTemplate,
  RoutineTemplateCategory,
  RoutineTemplateNeed,
} from './types';

interface ChangedLines {
  added: number;
  removed: number;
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

export function getTemplateCategoryLabel(category: RoutineTemplateCategory): string {
  return match(category)
    .with('code', () => 'Code')
    .with('product', () => 'Product')
    .with('watch', () => 'Watch')
    .with('reports', () => 'Reports')
    .with('home', () => 'Home')
    .exhaustive();
}

export function getTemplateNeedLabel(need: RoutineTemplateNeed): string {
  return match(need)
    .with('git-repository', () => 'Git repository')
    .with('github-cli', () => 'GitHub CLI')
    .with('macos', () => 'macOS')
    .exhaustive();
}

// A command takes no prompt, model or memory, so a template never changes to one or from one.
export function checkCanUseAgent(template: RoutineTemplate, agent: AgentName): boolean {
  if (agent === template.agent) return true;
  return match(agent)
    .with('claude', 'codex', () => template.command === null)
    .with('command', () => false)
    .exhaustive();
}

// A schedule as a routine file writes it: a cron, or manual. null when it is neither.
export function describeScheduleValue(schedule: string): string | null {
  const value = schedule.trim();
  if (value === 'manual') return 'Manual';
  try {
    parseCron(value);
  } catch {
    return null;
  }
  return describeCron(value);
}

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

// Each chain from its first routine. A routine in a loop and the routines after it are in none.
export function listFlows<T extends ChainedRoutine>(routines: T[]): Flow<T>[] {
  const looped = new Set(listChainLoops(routines).flat());
  const names = new Set(routines.map(routine => routine.name));
  const listNext = (name: RoutineName) =>
    routines.filter(routine => routine.startsAfter === name && !looped.has(routine.name));
  return routines.flatMap(routine => {
    const isStart =
      !looped.has(routine.name) &&
      (routine.startsAfter === null || !names.has(routine.startsAfter));
    if (!isStart) return [];
    const steps: T[][] = [];
    for (let step = [routine]; step.length > 0; step = step.flatMap(({ name }) => listNext(name))) {
      steps.push(step);
    }
    return steps.length > 1 ? [{ start: routine.name, steps }] : [];
  });
}

function toTime(iso: string): number {
  return Date.parse(iso);
}

// The daemon starts a routine once for the runs before it that ended since its last look, so a
// chained run belongs to the last run before it that ended before it started.
function findChainedRun(
  before: RunRecord,
  routine: RoutineName,
  runs: RunRecord[],
): RunRecord | undefined {
  if (before.endedAt === null) return undefined;
  const endedAt = toTime(before.endedAt);
  const nextEndedAt = Math.min(
    ...runs.flatMap(run =>
      run.routine === before.routine && run.endedAt !== null && toTime(run.endedAt) > endedAt
        ? [toTime(run.endedAt)]
        : [],
    ),
  );
  return runs
    .filter(
      run =>
        run.routine === routine &&
        isMatching({ trigger: 'chain' }, run) &&
        toTime(run.startedAt) >= endedAt &&
        toTime(run.startedAt) < nextEndedAt,
    )
    .toSorted((a, b) => toTime(a.startedAt) - toTime(b.startedAt))[0];
}

function checkNeedsUser(run: RunRecord): boolean {
  const hasSucceeded = isMatching({ status: 'succeeded' }, run);
  return !checkIsRunActive(run) && (!hasSucceeded || run.blockedActions.length > 0);
}

function getFlowCardState(runs: RunRecord[]): FlowCardState {
  if (runs.some(checkNeedsUser)) return 'needs_you';
  return runs.some(checkIsRunActive) ? 'working' : 'done';
}

// One card for each run that entered the flow on its own, by schedule, by hand or through a
// webhook, among the runs given, the newest first. A later routine's own run gets a card only
// when it started the chain or needs the user, so its quiet checks stay off the board.
export function listFlowCards<T extends ChainedRoutine>(
  flow: Flow<T>,
  runs: RunRecord[],
): FlowCard[] {
  const steps = new Map(
    flow.steps.flatMap((step, index) => step.map(({ name }) => [name, index] as const)),
  );
  const getStep = (run: RunRecord) => steps.get(run.routine) ?? 0;
  const routines = flow.steps.flat();
  const cards = runs
    .filter(run => steps.has(run.routine) && !isMatching({ trigger: 'chain' }, run))
    .toSorted(compareRunsByNewest)
    .map(start => {
      const cardRuns = [start];
      for (const before of cardRuns) {
        for (const next of routines.filter(({ startsAfter }) => startsAfter === before.routine)) {
          const run = findChainedRun(before, next.name, runs);
          if (run !== undefined) cardRuns.push(run);
        }
      }
      const state = getFlowCardState(cardRuns);
      const furthest = cardRuns.toSorted(
        (a, b) => getStep(b) - getStep(a) || toTime(b.startedAt) - toTime(a.startedAt),
      )[0];
      const shown =
        match(state)
          .with('needs_you', () => cardRuns.find(checkNeedsUser))
          .with('working', () => cardRuns.find(checkIsRunActive))
          .with('done', () => furthest)
          .exhaustive() ?? start;
      return {
        start,
        runs: cardRuns,
        run: shown,
        startStep: getStep(start),
        step: getStep(shown),
        state,
      };
    });
  return cards.filter(
    card =>
      card.start.routine === flow.start ||
      card.runs.length > 1 ||
      !isMatching({ state: 'done' }, card),
  );
}

export function getFlowCardStateLabel(state: FlowCardState): string {
  return match(state)
    .with('working', () => 'Working')
    .with('needs_you', () => 'Needs you')
    .with('done', () => 'Done')
    .exhaustive();
}
