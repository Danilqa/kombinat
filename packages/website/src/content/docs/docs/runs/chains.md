---
title: Chains and flows
description: Start a Kombinat routine when another one finishes, with its result, and tie each pass through the chain together as a flow run.
---

A chain starts a routine when a run of another routine ends. The next routine gets the result of the run before it. Use it to run work in steps. For example: fix issues, then review the pull requests, then draft the release notes.

## Start a routine after another

Add `startsAfter` with the name of the routine before it:

```markdown
---
name: pr-review-sweep
cwd: ~/projects/app
startsAfter: night-agent-tasks
startsWhen: succeeds
---

Review the pull requests that the run below opened.
```

| Setting       | Default    | What it does                                                      |
| ------------- | ---------- | ----------------------------------------------------------------- |
| `startsAfter` | none       | The routine whose runs start this one                             |
| `startsWhen`  | `succeeds` | How that run must end for this routine to start                   |
| `approval`    | `false`    | Wait for your decision first, see [Approval](/docs/runs/approval) |

`startsWhen` and `approval` need `startsAfter`. A routine can keep its own `schedule` too.

## When the next routine starts

| `startsWhen`   | The run before it                                                                    |
| -------------- | ------------------------------------------------------------------------------------ |
| `succeeds`     | succeeded                                                                            |
| `fails`        | failed, timed out or was aborted                                                     |
| `finishes`     | ended in any way: succeeded, failed, timed out or was aborted                        |
| `has-findings` | succeeded, nothing was blocked, and its result does not start with "No" or "Nothing" |

The next run starts within 30 seconds. It gets the result of the run before it below its prompt. Its trigger is `chain`, and it makes as many runs as its [`runs`](/docs/runs/several-runs) setting.

- When a run ends while the next routine still runs, the next routine starts once it is free. Several such runs start it once, after the newest.
- A disabled routine does not start.
- Only runs that end after you add `startsAfter` start the routine.
- Routines in a loop never start this way. For example, A starts after B and B starts after A.

## Check a chain

`kombinat validate` reports a `startsAfter` that names a missing routine or makes a loop. Run it after you change a chain.

## Flow runs

A run that no chain started, such as by schedule, by hand or by webhook, starts a flow run. The runs that start after it, step by step, belong to the same flow run. It is named after that first run.

The [`after` hook](/docs/hooks#variables) gets the first run in `KOMBINAT_FLOW_RUN`, as `<routine>/<run id>`.
