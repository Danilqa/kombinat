import { formatCount } from 'utils/number-format';
import { toApiError, type ApiError } from 'utils/response';

import type { RoutineName } from '../routine/ids';
import type { RunId } from './ids';
import { checkIsRunActive } from './status';
import type { RunRecord, RunWorktree, WorktreeBaseStep, WorktreeChanges } from './types';

export interface WorktreeRemoval {
  worktree: RunWorktree;
}

export function getWorktreeBranch(routine: RoutineName, id: RunId): string {
  return `kombinat/${routine}-${id}`;
}

export function getWorktreeChangesLabel({ fileCount, commits, uncommitted }: WorktreeChanges) {
  if (fileCount === 0)
    return commits === 0 ? 'No changes' : `No changes in ${formatCount(commits, 'commit')}`;
  const changed = `${formatCount(fileCount, 'file')} changed`;
  if (commits === 0) return `${changed}, not committed`;
  const committed = `${changed} in ${formatCount(commits, 'commit')}`;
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

export function decideRemoveWorktree(
  run: Pick<RunRecord, 'worktree' | 'status' | 'replyPid'>,
): ApiError | WorktreeRemoval {
  if (run.worktree === null) return toApiError(404, 'This run has no worktree');
  if (checkIsRunActive(run)) {
    return toApiError(
      409,
      'The run is still working in its worktree. Remove it once the run is done',
    );
  }
  return { worktree: run.worktree };
}
