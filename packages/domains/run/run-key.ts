import { isMatching } from 'ts-pattern';

import { runKeySchema } from './schemas';
import type { RunKey, RunRecord } from './types';

export function toRunKey({ routine, id }: RunKey): RunKey {
  return { routine, id };
}

export function checkIsSameRun(a: RunKey, b: RunKey): boolean {
  return a.routine === b.routine && a.id === b.id;
}

export function toFlowRunKey(run: Pick<RunRecord, 'routine' | 'id' | 'flowRun'>): RunKey {
  return run.flowRun ?? toRunKey(run);
}

export function checkIsFirstRun(run: Pick<RunRecord, 'trigger' | 'startedAfter'>): boolean {
  return run.startedAfter === null && !isMatching({ trigger: 'chain' }, run);
}

export function findFlowRunKeyOfRun(
  run: Pick<RunRecord, 'routine' | 'id' | 'trigger' | 'startedAfter' | 'flowRun'>,
): RunKey | null {
  if (run.flowRun !== null) return run.flowRun;
  return checkIsFirstRun(run) ? toRunKey(run) : null;
}

export function formatRunKey({ routine, id }: RunKey): string {
  return `${routine}/${id}`;
}

const KEY_PART_PATTERN = /^[\w-]+$/;

export function parseRunKey(text: string): RunKey | null {
  const slash = text.indexOf('/');
  const routine = text.slice(0, slash);
  const id = text.slice(slash + 1);
  if (slash === -1 || !KEY_PART_PATTERN.test(routine) || !KEY_PART_PATTERN.test(id)) return null;
  return runKeySchema.parse({ routine, id });
}

interface ChainedRunLinks {
  startedAfter: RunKey;
  flowRun: RunKey;
}

export function toChainedRunLinks(
  before: Pick<RunRecord, 'routine' | 'id' | 'flowRun'>,
): ChainedRunLinks {
  return { startedAfter: toRunKey(before), flowRun: toFlowRunKey(before) };
}
