---
title: Several runs
description: Make each start of a Kombinat routine run several times, one after another or at once.
---

A routine can make several runs from one start, such as 3 runs to work on three issues. Use it when one run handles one item and there are more items than one run can take.

## Settings

| Setting       | Default | Values        | What it does                        |
| ------------- | ------- | ------------- | ----------------------------------- |
| `runs`        | `1`     | `1` to `20`   | How many runs each start makes      |
| `maxParallel` | `1`     | `1` to `runs` | How many of those runs work at once |

```markdown
---
name: fix-issues
schedule: '0 2 * * *'
cwd: ~/projects/app
worktree: true
runs: 3
maxParallel: 3
---

Pick one open issue labelled bug that no one works on, and fix it.
```

With `runs: 3`, each scheduled time, one-time run and run you start in the dashboard makes 3 runs. So does a [chain](/docs/runs/chains) or an [approved](/docs/runs/approval) result. A webhook request or a polled item starts one run each.

`maxParallel` can't be larger than `runs`. `kombinat validate` reports it.

## One after another or at once

By default, the runs work one after another. The next one starts when the one before it ends. With `maxParallel: 3`, all three start at once.

Give a routine with `maxParallel` above 1 [`worktree: true`](/docs/routines/worktrees), so the runs don't change the same checkout.

In the dashboard, you can also start a number of runs in one go, one after another or all at once. The routine file stays as it is.

The runs that wait are kept in the routine's [queue](/docs/runs#the-queue). They count as running, so a scheduled time that comes meanwhile waits in the queue too.
