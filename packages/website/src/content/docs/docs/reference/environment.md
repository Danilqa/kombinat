---
title: Environment variables
description: The variables that configure the Kombinat daemon, the ones it gives your commands and hooks, and the ones it removes.
---

Environment variables set the daemon's port, folders, limits and agent binaries. Kombinat also sets variables for your hooks and commands, so they know which run they belong to.

## Settings

| Variable                  | Default               | What it sets                                  |
| ------------------------- | --------------------- | --------------------------------------------- |
| `KOMBINAT_PORT`           | `7433`                | Dashboard port                                |
| `KOMBINAT_STATE_DIR`      | `~/.kombinat`         | Logs and history                              |
| `KOMBINAT_ROUTINES_DIR`   | `./routines`          | Routine files                                 |
| `KOMBINAT_MAX_CONCURRENT` | `3`                   | Runs the scheduler lets work at once          |
| `KOMBINAT_TICK_SECONDS`   | `30`                  | How often the daemon checks routines          |
| `KOMBINAT_PULL_MINUTES`   | `5`                   | Auto `git pull` interval, `0` to turn it off  |
| `KOMBINAT_PULL_BRANCH`    | `main`                | Branch the daemon pulls                       |
| `KOMBINAT_KEEP_AWAKE`     | on when installed     | Mac stays awake on power, `0` to turn it off  |
| `KOMBINAT_MANAGED`        | `1` when installed    | Pull and restart as the installed daemon does |
| `CLAUDE_BIN`              | `~/.local/bin/claude` | Claude Code binary                            |
| `CODEX_BIN`               | `codex`               | Codex binary                                  |

- `KOMBINAT_KEEP_AWAKE` works only on macOS. Set it to `1` to keep the Mac awake under `kombinat serve` in the foreground too.
- Set `KOMBINAT_MANAGED=1` when you run `kombinat serve` under your own supervisor, see [Linux](/docs/linux#run-without-systemd).

## Set them for the daemon

Set the variables before `pnpm kombinat install`. They are saved in the launchd or systemd config.

`install` saves only these variables of your shell:

- every variable that starts with `KOMBINAT_`
- `CLAUDE_BIN` and `CODEX_BIN`
- `LANG`, or `en_US.UTF-8` when it is not set
- `PATH`, with the Node folder and the usual system folders first
- `HOME`

So keep the secrets of your hooks and gates in `KOMBINAT_` variables, such as `KOMBINAT_SLACK_WEBHOOK_URL`. To change a variable later, set it and run `install` again.

## Variables your commands get

Kombinat sets these variables for the commands it starts:

| Variable                   | Value                                                          | Who gets it                                                |
| -------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- |
| `KOMBINAT_REPO`            | Your routines folder                                           | `check`, `before`, `after`, `poll`, `webhookGate`          |
| `KOMBINAT_ROUTINE`         | The routine's name                                             | `check`, `after`, `poll`, `webhookGate`, a `command` agent |
| `KOMBINAT_RUN_ID`          | The run's id, such as `hammer-1215-03122026`                   | `after`, a `command` agent                                 |
| `KOMBINAT_TRIGGER`         | `schedule`, `catch_up`, `manual`, `webhook`, `poll` or `chain` | `after`, a `command` agent                                 |
| `KOMBINAT_FLOW_RUN`        | The first run of its chain, as `<routine>/<run id>`            | `after`                                                    |
| `KOMBINAT_RUN_STATUS`      | `succeeded`, `failed` or `timed_out`                           | `after`                                                    |
| `KOMBINAT_WEBHOOK_HEADERS` | The request headers as JSON                                    | `webhookGate`                                              |

The hooks, `poll` and `webhookGate` also get `scripts/` of your routines folder first on `PATH`. So a script there runs by its name. See [Hooks](/docs/hooks), [Webhooks](/docs/runs/webhooks) and [Polling](/docs/runs/polling).

## Account variables

A routine with `account: personal` runs `claude` with `CLAUDE_CONFIG_DIR=~/.claude-personal`, or `codex` with `CODEX_HOME=~/.codex-personal`. See [Accounts](/docs/routines/accounts).

## Variables Kombinat removes

Claude Code and Codex runs use your subscription login, never an API key. A Claude run also must not think it runs inside Claude Code. So Kombinat removes these variables from the agents' environment:

| Agent  | Removed variables                                                                   |
| ------ | ----------------------------------------------------------------------------------- |
| Claude | `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `CLAUDECODE`, `CLAUDE_CODE_ENTRYPOINT` |
| Codex  | `OPENAI_API_KEY`, `CODEX_API_KEY`                                                   |
