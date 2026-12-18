---
title: Worktrees
description: Give each run a git worktree of its own on a new branch, so the agent never touches your checkout.
---

With `worktree: true`, each run gets a [git worktree](https://git-scm.com/docs/git-worktree) of its own, on a new branch. Use it for routines that edit code.

Without it, a routine works in its `cwd`. It can change or commit work that you have not finished there. Two such routines can also get in each other's way. A routine with `maxParallel` above 1 needs it too, so its runs don't change the same checkout. See [Several runs](/docs/runs/several-runs).

## Turn it on

```yaml
cwd: ~/Projects/app
worktree: true
before: pnpm install --frozen-lockfile
```

The `cwd` must be in a git repository with at least one commit. If not, the run fails before its agent starts.

## How a run uses its worktree

1. Before the run, Kombinat fetches the default branch of `origin`, the one `origin/HEAD` points to in a clone.
2. It adds a worktree on a new branch from it, `kombinat/<routine>-<run id>`, in `~/.kombinat/worktrees/<routine>/<run id>`.
3. The agent and the `before` and `after` hooks start in the worktree. They use the same subfolder of the repository as `cwd`.

The fetch has 10 seconds. When it fails or takes longer, the worktree starts from the branch as it was last fetched. A repository without `origin/HEAD` starts from the commit your checkout is on.

A worktree holds only the files git tracks. Use `before` to install dependencies or copy a `.env`. The [`check` hook](/docs/hooks#check) runs in `cwd`, before the worktree exists.

A run that changed and committed nothing takes its worktree and its branch with it.

## Clean up

You can remove a run's worktree in the dashboard. Kombinat deletes the folder and keeps the branch, so its commits stay.

Kombinat never removes a worktree with changes that are not committed. Commit them first, or delete them with `git worktree remove --force <folder>`.

When Kombinat deletes old runs, it removes their worktrees too, see [Run history](/docs/how-it-works#run-history). A worktree with changes that are not committed stays. The branch always stays.

## Continue a run

A message to a finished run resumes its session in its worktree. If the worktree was removed, Kombinat adds it again on the run's branch first, without running `before`.
