import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getCheckoutCwd, getWorktreeBaseStep, getWorktreeChangesLabel } from './worktree';

test('the changes of a worktree say how many files changed and what is not committed', () => {
  const label = (fileCount: number, commits: number, uncommitted: number) =>
    getWorktreeChangesLabel({ files: [], fileCount, added: 0, removed: 0, commits, uncommitted });
  assert.equal(label(0, 0, 0), 'No changes');
  assert.equal(label(0, 2, 0), 'No changes in 2 commits');
  assert.equal(label(1, 1, 0), '1 file changed in 1 commit');
  assert.equal(label(2, 0, 2), '2 files changed, not committed');
  assert.equal(label(3, 2, 1), '3 files changed in 2 commits, 1 not committed');
});

test('the cwd of a worktree run maps back to the same folder in the checkout', () => {
  const worktree = {
    branch: 'kombinat/fixer-20261117T090000Z-wtre',
    path: '/state/worktrees/fixer/20261117T090000Z-wtre',
    checkout: '/code/shop',
    base: 'origin/main',
    baseCommit: '3f2a1bc',
    changes: null,
    state: 'removed' as const,
  };
  assert.equal(
    getCheckoutCwd({ ...worktree, cwd: `${worktree.path}/apps/web` }),
    '/code/shop/apps/web',
  );
  assert.equal(getCheckoutCwd({ ...worktree, cwd: worktree.path }), '/code/shop');
});

test('a change reaches the next worktrees by the step their base needs', () => {
  const worktree = {
    branch: 'kombinat/fixer-20261117T090000Z-wtre',
    path: '/state/worktrees/fixer/20261117T090000Z-wtre',
    cwd: '/state/worktrees/fixer/20261117T090000Z-wtre',
    checkout: '/code/shop',
    baseCommit: '3f2a1bc9d8e7f60512a4b3c2d1e0f9a8b7c6d5e4',
    changes: null,
    state: 'present' as const,
  };
  assert.deepEqual(getWorktreeBaseStep({ ...worktree, base: 'origin/main' }), {
    verb: 'push',
    branch: 'origin/main',
  });
  assert.deepEqual(getWorktreeBaseStep({ ...worktree, base: 'feature/totals' }), {
    verb: 'commit',
    branch: 'feature/totals',
  });
  assert.deepEqual(getWorktreeBaseStep({ ...worktree, base: '3f2a1bc' }), {
    verb: 'commit',
    branch: null,
  });
});
