---
title: CLI commands
description: Every kombinat command with its arguments and flags.
---

The `kombinat` command sets up a routines folder, runs the daemon and shows the dashboard in the terminal. Run it from your routines folder, the folder that holds `routines/`. `init`, `connect` and `tui --url` work in any folder.

With pnpm, run `pnpm kombinat <command>`. With npm, use `npx kombinat`, and with Yarn, `yarn kombinat`. Without a command, `kombinat` prints the list of commands.

## Commands

| Command                 | What it does                                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `init [folder]`         | Adds the missing `package.json`, example routines, `README.md` and `.gitignore`, then installs. It never overwrites a file. |
| `list`                  | Shows each routine with its agent, schedule, next run and last status.                                                      |
| `validate`              | Checks every routine file and `routines/defaults.yaml`.                                                                     |
| `run <name>`            | Runs one routine now, in the foreground.                                                                                    |
| `tui`                   | Opens the dashboard in the terminal. Works over ssh.                                                                        |
| `connect <destination>` | Opens the dashboard of a daemon on another machine through an SSH tunnel.                                                   |
| `login <account>`       | Signs an account in to Claude or Codex, for routines with `account: <account>`.                                             |
| `readme`                | Updates the routines table in `README.md`.                                                                                  |
| `install`               | Starts the daemon as a launchd agent on macOS or a systemd user service on Linux.                                           |
| `uninstall`             | Stops the daemon and removes its launchd or systemd file.                                                                   |
| `status`                | Shows the daemon and scheduler state.                                                                                       |
| `serve`                 | Runs the scheduler and the dashboard in the foreground. This is what launchd or systemd runs.                               |
| `pull`                  | Runs `git pull` once, the way the daemon does.                                                                              |
| `reply <name> <run id>` | Continues a run's agent session with the last message sent to it. The daemon runs this.                                     |
| `dev`                   | Takes over from the daemon in a checkout of the Kombinat repository. For working on Kombinat itself.                        |

## init

```bash
npx kombinat init my-routines
```

Creates the files in `[folder]`, or in the current folder without it. Then it installs the dependencies.

| Flag           | What it does                         |
| -------------- | ------------------------------------ |
| `--no-install` | Creates the files but skips install. |

## list

Prints one line per routine: whether it is enabled, its name, agent and schedule, its next run and its last run.

## validate

Checks every routine file and `routines/defaults.yaml`. It prints `<n> routine(s) ok` when it finds nothing. Otherwise it prints each problem and exits with code 1. See [Check your files](/docs/routines/files#check-your-files) for what it reports.

## run

```bash
pnpm kombinat run fix-e2e-tests
```

Runs the routine now, in the foreground, without its `check`. When the run ends, it prints the run as JSON. It exits with 0 when the run succeeded and 1 otherwise.

The daemon starts each run with this command and passes these flags. You don't need them by hand.

| Flag                             | Value                                                                    |
| -------------------------------- | ------------------------------------------------------------------------ |
| `--trigger <trigger>`            | `manual` (default), `schedule`, `catch_up`, `webhook`, `poll` or `chain` |
| `--scheduled-for <time>`         | The scheduled time the run is for                                        |
| `--run-id <id>`                  | The run's id: letters, digits, `_` and `-`                               |
| `--conversation <key>`           | The conversation of a webhook or polled item                             |
| `--started-after <routine>/<id>` | The run that started this one in a chain                                 |
| `--flow-run <routine>/<id>`      | The first run of its chain                                               |

## tui

```bash
pnpm kombinat tui
```

Opens the dashboard in the terminal. It talks to the daemon on this machine.

| Flag          | What it does                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `--url <url>` | Talks to the daemon at this `http` or `https` address instead, such as `https://mac-mini.example.ts.net` |

## connect

```bash
npx kombinat connect admin@mac-mini
```

Opens an SSH tunnel to the daemon on `<destination>`, then opens the dashboard in the browser. `<destination>` is anything `ssh` accepts. Press Ctrl-C to disconnect. See [Remote access](/docs/remote-access).

| Flag            | What it does                                                |
| --------------- | ----------------------------------------------------------- |
| `--tui`         | Opens the dashboard in the terminal instead of the browser. |
| `--port <port>` | The daemon's port on the other machine. Default `7433`.     |

## login

```bash
kombinat login personal
kombinat login personal --agent codex
```

Signs `<account>` in to Claude in `~/.claude-<account>`, or to Codex in `~/.codex-<account>`. Then add `account: <account>` to a routine. `login primary` signs in the machine's own login. See [Accounts](/docs/routines/accounts).

| Flag              | What it does                   |
| ----------------- | ------------------------------ |
| `--agent <agent>` | `claude` (default) or `codex`. |

## readme

Writes the table of your routines into `README.md`, between the `<!-- routines:start -->` and `<!-- routines:end -->` lines. It stops with an error when `README.md` has no such lines.

## install

Starts the daemon in the background. It keeps running after a reboot. Run it again to restart the daemon with new settings, or in another folder to move the daemon there.

- `kombinat` must be a dependency of the project, and the folder must have `routines/`.
- On macOS, it writes `~/Library/LaunchAgents/com.kombinat.daemon.plist`. On Linux, it writes a systemd user service, see [Linux](/docs/linux).
- It saves the `KOMBINAT_*`, `CLAUDE_BIN` and `CODEX_BIN` variables of your shell for the daemon, see [Environment variables](/docs/reference/environment).

## uninstall

Stops the daemon and removes its launchd or systemd file. Logs and run history stay in `~/.kombinat/`.

## status

Prints the state of the launchd job or the systemd service, then the scheduler state as JSON.

## serve

```bash
npx kombinat serve
```

Runs the scheduler and the dashboard at `http://localhost:7433` in the foreground. Press Ctrl-C to stop it.

Under launchd or systemd, or with `KOMBINAT_MANAGED=1`, it also pulls the folder every 5 minutes. When the lockfile changes, it installs the dependencies and restarts. In the foreground without `KOMBINAT_MANAGED=1`, it asks in its log for a restart instead.

| Flag             | What it does                                                     |
| ---------------- | ---------------------------------------------------------------- |
| `--no-scheduler` | Serves the dashboard but starts no scheduled runs.               |
| `--no-watch`     | Does not pull the folder and does not restart when files change. |

## pull

Runs `git pull --ff-only` once, as the daemon does. It pulls only when the checkout is on `main`, or the branch in `KOMBINAT_PULL_BRANCH`, and has no local changes. It prints what it did, and exits with code 1 when the pull failed.

## reply

```bash
kombinat reply <name> <run id>
```

Continues the agent session of a run with the last message sent to it from the dashboard or a webhook. The daemon runs this command. It prints the run as JSON.

## dev

Works only in a checkout of the Kombinat repository. It stops the installed daemon and runs the scheduler and the API from the checkout, with the Vite dev server. Ctrl-C hands back to the daemon. Takes `--no-scheduler`.
