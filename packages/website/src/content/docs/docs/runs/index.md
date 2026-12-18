---
title: Ways to start a run
description: Every way a Kombinat routine starts a run, from a schedule and runs by hand to webhooks, polling and chains, and the rules they share.
---

A run is one pass of a routine's agent over its prompt. Several things can start one: a clock, you, another app or another routine. A routine can use any mix of them.

## All the ways

| Way      | What starts it                               | How you set it up                       | Trigger                                    | Details                               |
| -------- | -------------------------------------------- | --------------------------------------- | ------------------------------------------ | ------------------------------------- |
| Schedule | The daemon, at each time of a cron           | `schedule` in the routine file          | `schedule`, or `catch_up` after a sleep    | [Schedule](/docs/runs/schedule)       |
| By hand  | You, in the dashboard or with `kombinat run` | The dashboard, or `kombinat run <name>` | `manual`, or `schedule` for a one-time run | [Run by hand](#run-by-hand)           |
| Webhook  | Another app, with a POST request             | `webhook: true`                         | `webhook`                                  | [Webhooks](/docs/runs/webhooks)       |
| Poll     | A command that lists new items               | `poll`                                  | `poll`                                     | [Polling](/docs/runs/polling)         |
| Chain    | The end of a run of another routine          | `startsAfter`                           | `chain`                                    | [Chains and flows](/docs/runs/chains) |
| Approval | You approve the result of the run before     | `approval: true` with `startsAfter`     | `chain`                                    | [Approval](/docs/runs/approval)       |

The [`after` hook](/docs/hooks#after) gets the trigger in `KOMBINAT_TRIGGER`.

## Run by hand

You can start any routine yourself, with or without a schedule. Use it to try a new routine, to rerun one after a fix or for a one-off task.

A run you start in the dashboard:

- starts at once, even when 3 runs already work, see [Concurrency limit](#concurrency-limit)
- skips the routine's [`check`](/docs/hooks#check), since you asked for the run
- makes as many runs as the routine's [`runs`](/docs/runs/several-runs) setting, 1 by default
- can't start while the routine runs
- has the trigger `manual`

The dashboard can also run a routine once with a prompt of your own. The prompt runs in that routine's folder, with its agent and settings. The routine file stays as it is.

### Run once at a later time

In the dashboard, you can also plan a one-time run, such as tonight. The time is kept on this machine, not in the routine file.

- The time must be in the future and within a year.
- A routine can have up to 20 such times.
- When the routine is off at that time, the run is skipped.
- The run waits while the routine is still running.
- After a sleep, the routine runs once for all its missed one-time runs.

A one-time run counts as a scheduled run. Its trigger is `schedule`, or `catch_up` after a sleep.

### kombinat run

To run a routine in the foreground of a terminal, run this in your routines folder:

```bash
npx kombinat run <name>
```

- The run has the trigger `manual` and skips the routine's `check`.
- When it ends, it prints the finished run as JSON, the same object that the [after hook](/docs/hooks#after) gets.
- It exits with `0` when the run succeeded, and `1` otherwise.

## Rules they share

Every way starts the same kind of run. The routine's agent, folder, hooks and limits apply to all of them. Only scheduled times run the routine's [`check`](/docs/hooks#check). A few more rules decide when a run can start.

### No overlap

A routine never runs twice at the same time, unless its [`maxParallel`](/docs/runs/several-runs) allows it. Each way handles a busy routine in its own way:

| Way                     | While the routine runs                                                        |
| ----------------------- | ----------------------------------------------------------------------------- |
| Schedule                | The time waits in the queue. Only one time waits, and a later one is skipped. |
| Schedule with a `check` | The time is skipped. The next time checks again.                              |
| By hand                 | A one-time run waits until the routine is free. Other runs can't start.       |
| Webhook, poll           | Waits in the queue, up to 100 requests and polled items.                      |
| Chain                   | Starts once the routine is free.                                              |

A run that waits for a usage limit to reset, or for its next attempt, counts as running. So do the runs that wait in its queue.

### The queue

Runs that wait for their routine are kept in its queue, oldest first. The daemon checks the queue every 30 seconds and starts the oldest run that can start. Queued runs also wait while the Claude plan of the routine's account is at its usage limit. They start after the reset.

You can cancel queued runs in the dashboard.

### Concurrency limit

The daemon starts a run only while fewer than 3 runs work. This covers scheduled times, one-time runs, chains, approved results and queued runs. Set `KOMBINAT_MAX_CONCURRENT` to change the number, see [Environment variables](/docs/reference/environment).

Some runs start at once, even at the limit:

- a run you start by hand in the dashboard
- a message to a run
- a webhook request or a polled item, when its routine is free

So more than 3 runs can work for a while. A run that waits for a usage limit, or for its next attempt, does not count toward the limit.
