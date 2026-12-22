---
title: How it works
description: A small daemon starts the agents of due routines, serves the dashboard and keeps the run history on your machine.
---

Kombinat is a small daemon on your machine. It reads your routine files, starts their agents when they are due, serves the dashboard and keeps the run history.

## Routines

Each routine is a markdown file in `routines/`. The frontmatter at the top sets the schedule and the other settings. The rest of the file is the prompt. See [Routine files](/docs/routines/files).

## The daemon

- Every 30 seconds, the daemon checks which routines are due and starts their agents.
- It serves the dashboard at <http://localhost:7433>.
- launchd on macOS or systemd on Linux keeps the daemon running and starts it again after a reboot. `kombinat install` sets this up.
- Every 5 minutes, it runs `git pull` in your routines folder. Merged changes go live on their own, see [Updating](/docs/updating).

Routines run only while the computer is awake and you are logged in. On Linux, [lingering](/docs/linux#lingering) lets them run while you are logged out. To change the port, the check interval and other defaults, see [Environment variables](/docs/reference/environment).

## Run history

Kombinat keeps the logs, the run history and the [memory](/docs/routines/memory) of each routine in `~/.kombinat/`. It keeps runs forever by default.

To delete old runs and [webhook calls](/docs/runs/webhooks#call-log), set how long to keep runs in either dashboard: 1 week, 1 month, 3 months or forever. Older runs and webhook calls are then deleted right away. The last run of each routine is always kept.

## Messages to a run

In the dashboard, you can send a message to the agent of a run. The reply works in the routine's folder, with the routine's agent and permissions.

- A finished run continues its agent session with your message. While the routine runs again, a finished run takes messages only once that run is done.
- Claude reads a message to a running run at its next step, without stopping the run. You can also have it wait until the run ends.
- Codex can't read messages while it works. It gets your message once the run ends.
- A `command` run has no agent session, so it takes no messages.

A [webhook conversation](/docs/runs/webhooks#conversations) sends its follow-up messages to a run the same way.

## Logins

Claude Code and Codex run on your subscription login, not an API key. Kombinat removes the API key variables from their environment, see [Variables Kombinat removes](/docs/reference/environment#variables-kombinat-removes).

To run routines on more than one login, such as work and personal, see [Accounts](/docs/routines/accounts).
