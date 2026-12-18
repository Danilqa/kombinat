---
title: Schedule
description: Run a Kombinat routine on a cron schedule in local time, and what happens after a sleep or while the routine still runs.
---

A schedule starts a routine at fixed times, such as every weekday at 9:00. Use it for work that should happen on its own, without anyone starting it.

## Set a schedule

Add `schedule` to the routine's frontmatter. It is a cron of 5 fields, in the machine's local time:

```markdown
---
name: morning-digest
schedule: '30 8 * * 1-5'
cwd: ~/projects/app
---

Summarize what changed in the repo since yesterday.
```

This routine runs at 8:30 from Monday to Friday. Put the cron in quotes, since it holds `*`.

| Field            | Values                                   |
| ---------------- | ---------------------------------------- |
| Minute           | `0` to `59`                              |
| Hour             | `0` to `23`                              |
| Day of the month | `1` to `31`                              |
| Month            | `1` to `12`                              |
| Day of the week  | `0` to `7`, where `0` and `7` are Sunday |

Each field takes a number, or `*` for any value. It also takes a range such as `1-5`, a list such as `1,15` and a step such as `*/15`. Names such as `MON` or `JAN` don't work. If you set both the day of the month and the day of the week, a day that matches either one counts.

`kombinat validate` reports a cron that is not valid. The daemon reads the change at its next check, with no restart.

## Run only on demand

With `schedule: manual`, or with no `schedule` at all, the routine has no scheduled times. It still runs [by hand](/docs/runs#run-by-hand), by [webhook](/docs/runs/webhooks), by [poll](/docs/runs/polling) or in a [chain](/docs/runs/chains).

A routine without scheduled times can't have a [`check`](/docs/hooks#check). Kombinat refuses to load it.

## Turn a routine off

`enabled: false` keeps the file but turns the routine off:

- Its scheduled times and one-time runs are skipped, with the reason "disabled".
- Webhook requests get `409`, and polls stop.
- Webhook requests and polled items in its queue wait until it is on again.
- A chain does not start it.

Remove the line, or set `enabled: true`, to turn it on again.

## Sleep and catch-up

Routines run only while the computer is awake. When it was asleep, or the daemon was off, each routine runs once for its latest missed time. It looks up to 7 days back. Such a run has the trigger `catch_up`.

On macOS, the installed daemon keeps the Mac awake while it is on power:

- On battery, the Mac sleeps as usual.
- A laptop with a closed lid can still sleep.
- macOS has a system-wide switch that turns sleep off, `sudo pmset -a disablesleep 1`. Kombinat does not touch it.

Set `KOMBINAT_KEEP_AWAKE=0` to let the Mac sleep, see [Environment variables](/docs/reference/environment).

## When the routine is still running

When a time comes while the routine still runs, the time waits in the routine's queue. It starts once the routine is free. Only one time waits. A later time, while one waits, is skipped. A routine with a `check` skips the time instead, and its next time checks again.

At most 3 runs work at once, so a due time can also wait for a free slot. See [No overlap](/docs/runs#no-overlap) and [Concurrency limit](/docs/runs#concurrency-limit).

## Skip a time when there is nothing to do

A routine that watches for work often finds none. Add a [`check`](/docs/hooks#check) command, and the run starts only when the check finds work. A skipped run starts no agent and spends no tokens.
