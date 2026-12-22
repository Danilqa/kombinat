<img src=".github/assets/banner.png" alt="Kombinat: routines in your repo, run by AI agents 24/7" width="100%" />

[![Codacy Badge](https://app.codacy.com/project/badge/Grade/8d9fefe1e3c64b2c9e2e241e2d6f6b67)](https://app.codacy.com/gh/Danilqa/kombinat?utm_source=github.com&utm_medium=referral&utm_content=Danilqa/kombinat&utm_campaign=Badge_Grade)

> 🏃‍♀️ Run AI agents on a schedule or webhook, from markdown files in your repo. On your Mac or Linux machine, with the plan you already pay for.

[Live demo](https://kombinat.tech/) · [Docs](https://kombinat.tech/docs) · [80-second video](https://www.youtube.com/watch?v=P6f0QCEyr68) · [Quickstart](#-quickstart) · [Design system](https://kombinat.tech/design-system/) · ⭐ [Star on GitHub](https://github.com/Danilqa/kombinat)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/diagram-dark.png" />
  <img src=".github/assets/diagram-light.png" alt="Schedules, polls, webhooks and workflows start routines that Kombinat runs with Claude or Codex on your machine, in your environment and on your subscription" width="100%" />
</picture>

## ✨ Features

- **Routines in git.** One markdown file each, live within 5 minutes of the merge. Start from a template on the dashboard.
- **Schedule, polling or webhook.** Cron, once at a time you pick, or a request from Linear, GitHub or any other app.
- **Any agent.** Claude Code, Codex or any other CLI.
- **Your setup.** Your logins, skills, MCP servers, browser and `CLAUDE.md`.
- **No API bill.** Runs on your subscription.
- **Several subscriptions.** Run routines on more than one Claude or Codex login at once, such as work and personal.
- **Insights.** Monitor your token spending, and the numbers your routines report, such as pull requests opened.
- **Waits out limits.** A run that hits a Claude usage limit continues after the reset.
- **Retries errors.** A run that stops with an error can try again a few minutes later, right where it stopped.
- **Skips idle runs.** A check command skips a scheduled run when there is nothing to do, so you spend no tokens.
- **Several runs.** Start a routine several times in one go, such as once per issue, in a row or in parallel.
- **Chains.** Start a routine when another one finishes, with its result.
- **Memory.** A routine can carry notes from one run to the next. Off by default.
- **Inbox.** Unread runs, with failures and findings first, and a notification for the ones you pick.
- **Full transcripts.** Search them, chat to continue any run or to steer one while it works, and share one as a Markdown or HTML file.
- **Everywhere.** Dashboard in the browser, the terminal or as a PWA on your phone and computer.
- **Guardrails.** Timeouts, a dollar or token budget, no overlapping runs and catch-up after sleep.
- **Small.** One command, two dependencies, no cloud, no database, no telemetry.

## 😄 Fun fact

Kombinat runs as a **software factory** that improves and promotes itself. See for yourself in the [closed issues](https://github.com/Danilqa/kombinat/issues?q=is%3Aissue%20state%3Aclosed).

## 🤨 What to run?

A routine can be basically any automation, for your team or at home. Teams use them to work through issues overnight, fix bugs and flaky tests, remove dead code, watch production and draft release notes. At home, routines can look for discounts, book appointments, check the weather or tell you when a website changes.

See example routines in the [live demo](https://kombinat.tech/).

## ⚡ Quickstart

You need Node 24 and Claude Code or Codex, logged in. On Linux, see [the Linux setup](https://kombinat.tech/docs/linux).

1. Create a folder with example routines.

   ```bash
   npx kombinat init my-routines
   ```

   In an existing repo, run `npx kombinat init` in its root, or `pnpm dlx kombinat init` if it uses pnpm. It never overwrites a file.

2. Start it.

   ```bash
   cd my-routines
   npx kombinat serve
   ```

   Open <http://localhost:7433>. To keep it running in the background and after reboots, stop it and run `npx kombinat install`.

3. Add your own routines to `routines/`, see [Writing a routine](#%EF%B8%8F-writing-a-routine). No restart needed.

## 👀 Monitoring

<img src=".github/assets/dashboard.gif" alt="A tour of the Kombinat dashboard: routines, calendar, runs, inbox, daemon status, search and a run transcript" width="100%" />

The daemon serves a dashboard at <http://localhost:7433>.

- Routines
- Flows
- Calendar
- Runs
- Insights
- Inbox
- Daemon status
- Search

### In the terminal

<img src=".github/assets/tui.png" alt="Kombinat in the terminal: routines, recent runs and a routine's run history" width="100%" />

`pnpm kombinat tui` shows the same in the terminal. It works over ssh. Press `?` for keys.

## 🗺️ Remote access

To open the dashboard from your laptop or phone, connect over SSH with `npx kombinat connect`, or share it in your tailnet with Tailscale Serve. See [Remote access](https://kombinat.tech/docs/remote-access).

## 🤓 How it works

A small daemon starts the agents of due routines, serves the dashboard and keeps the run history. See [How it works](https://kombinat.tech/docs/how-it-works).

## 👮🏻 Security

The dashboard has no login, and agents can do whatever their routine's permissions allow. Read [Security](https://kombinat.tech/docs/security) before you open the dashboard to other people or let a routine read issues, chats or webhooks.

## 🫵 Commands

Run them from the folder with `routines/`. With npm, use `npx kombinat` instead of `pnpm kombinat`, with Yarn `yarn kombinat`.

```bash
pnpm kombinat init [folder]  # add the missing package.json, example routines, README and .gitignore
pnpm kombinat list           # routines, next run, last status
pnpm kombinat run <name>     # run a routine now, in the foreground
pnpm kombinat validate       # check all routine files, including misspelled settings
pnpm kombinat tui            # dashboard in the terminal, works over ssh
pnpm kombinat status         # daemon and scheduler state
pnpm kombinat readme         # update the routines table in README.md
pnpm kombinat uninstall      # stop and remove the daemon
```

## ✍️ Writing a routine

```markdown
---
name: fix-e2e-tests
description: Finds the failing e2e test and fixes it
schedule: '30 11 * * *'
cwd: ~/projects/app
agent: claude
model: claude-opus-5-5
fallbackModel: claude-sonnet-5-5
effort: high
timeoutMinutes: 55
---

1. Open the latest failed e2e run on GitHub ...
```

To start from a ready routine instead, click New routine on the dashboard's Routines page, pick a template, set its name, folder and schedule, choose the agent and model, and change its prompt to fit your project. It writes the file for you. Commit it to keep it in git.

To have Claude Code write routines for you, add the Kombinat plugin. Its skills write routines and webhook gates, find out why a run failed, review your routines and move your cron jobs over:

```
/plugin marketplace add Danilqa/kombinat
/plugin install kombinat@kombinat
```

To update them, see [packages/skills](packages/skills/README.md#install).

- `name` must match the file name.
- `schedule` is a 5-field cron in local time, or `manual` to run only on demand.
- `cwd` is where the agent starts.
- `worktree: true` gives each run a git worktree of its own, on a new branch, so the agent never touches your checkout in `cwd`, see [Worktrees](https://kombinat.tech/docs/routines/worktrees).
- `agent` is `claude` (default), `codex` or `command`.
- `account` is the login the agent runs on, such as `personal`, so the routine uses that plan and its limits. Without it, the routine runs on the machine's own login, called `primary`. See [Accounts](#accounts).
- `timeoutMinutes` stops the run after this time. Default 55.
- `retries` is how many more attempts a run gets when it fails or times out, 5 minutes apart. Default 0, at most 10. See [Retries](#retries).
- `runs` is how many runs each start makes, such as 3 to work on three issues. Default 1, at most 20. See [Several runs](#several-runs).
- `maxParallel` is how many of those runs work at once. Default 1, one after another.
- `check` is an optional shell command that runs before each scheduled run and skips it when there is nothing to do, so the agent spends no tokens then. Exit 0 starts the run and exit 78 skips it, see [Check](https://kombinat.tech/docs/hooks#check).
- `before` is an optional shell command that runs first. If it fails or takes more than 3 minutes, the run fails.
- `after` is an optional shell command that runs last, whatever the outcome, for example to post failures to Slack. It gets the finished run on stdin and cannot change it, see [Hooks](https://kombinat.tech/docs/hooks). `routines/defaults.yaml` can give every routine the same one, and `after: false` turns that off, see [Default after hook](https://kombinat.tech/docs/hooks#default-after-hook).
- `startsAfter` is another routine whose runs start this one, with their result, see [Chains](#chains).
- `approval: true` makes a routine with `startsAfter` wait until you approve the result of the run before it, see [Approval](#approval).
- `enabled: false` keeps the file but stops the schedule.
- `group` is a name, such as `on-call`, that routines of one job share. The Routines page gets a Group filter that shows the routines of one group at a time, or the routines without a group under No group.
- `webhook: true` lets other apps start the routine with a request, see [Webhooks](https://kombinat.tech/docs/runs/webhooks).
- `poll` is an optional shell command that lists items, such as the open pull requests, every `pollMinutes`, and each new item starts a run, for apps that cannot reach your machine with a request, see [Polling](https://kombinat.tech/docs/runs/polling).
- `memory: true` keeps notes that carry over between runs, see below. Off by default.
- `metrics` names the numbers each run reports, such as `pullRequests, issuesFiled`, which Insights adds up, see [Metrics](#metrics).

`kombinat validate` checks every routine file and `routines/defaults.yaml`. It reports settings it does not know, such as `scheduel`, settings set twice, the first wrong value in each file, and a `startsAfter` that names a missing routine or makes a loop. The daemon doesn't warn about unknown or repeated settings. Run `validate` after you edit a routine.

Changes apply on the next check, no restart needed. Write the prompt so the agent never has to ask a question: nobody will answer. When there is nothing to do, have it start its answer with "No" or "Nothing", such as "No open incidents.", so the dashboard's Inbox files the run under Nothing to report. When the agent may have to stop on an error, add [`onAgentGiveUp: fail`](#agents), so such a run fails instead of succeeding.

### Retries

With `retries: 2`, a run that stops with an error, such as a stream idle timeout or a hang that hits `timeoutMinutes`, shows Retrying and tries again 5 minutes later, up to 2 more times. The next attempt continues the agent's session where it stopped. Without a session, such as for `command` or after a failed `before`, it starts over with `before`. Each attempt gets the whole `timeoutMinutes`.

The run's page shows the error and when the next attempt starts, with Retry now and Stop retrying. Its transcript marks where each attempt stopped. A run that hits its `maxBudgetUsd`, its `maxBudgetTokens` or a usage limit is not retried, and neither is one whose `cwd` or agent is missing or whose agent gave up with [`onAgentGiveUp: fail`](#agents). The `after` hook and the Inbox see only how the last attempt ended.

### Several runs

With `runs: 3`, each scheduled time, Run now and one-time run starts 3 runs. By default they run one after another: the next one starts when the one before it ends. With `maxParallel: 3`, all three start at once. Give such a routine `worktree: true`, so the runs don't change the same checkout.

The runs that wait show in the Queue tab of the routine's page, with the webhooks, polled items and scheduled times that wait, oldest first. Remove one with its ✕, or all of them with Cancel all. They also wait while the Claude plan of their account is at its usage limit, and start after the reset. Webhooks start one run each.

To start a routine several times just once, open the menu next to Run now and pick Run several times.

### Chains

To run work in steps, such as fix issues, then review the pull requests, then draft the release notes, start each routine when the one before it finishes:

```markdown
---
name: pr-review-sweep
cwd: ~/projects/app
startsAfter: night-agent-tasks
startsWhen: succeeds
---
```

`startsWhen` is `succeeds` (default), `fails`, which also covers a run that timed out or was aborted, `finishes`, which is either, or `has-findings`: the run succeeded, nothing was blocked and its result does not start with "No" or "Nothing", as the Inbox files it. The next run starts within 30 seconds and gets the result of the run before it below its prompt. A routine can keep its own `schedule` too.

- A run that ends while the next routine still runs makes it start once it is idle. Several such runs start it once, after the newest.
- A disabled routine does not start. Only runs that end after you add `startsAfter` start the routine.
- Routines that start after each other in a loop, such as A after B and B after A, never start this way. `kombinat validate` reports the loop.
- The routine's page shows Starts after, Then runs and a Chain card with every routine of the chain in order and its last run.
- A run that no chain started, such as by schedule, by hand or by webhook, and the runs that start after it, step by step, make a flow run, named after that first run. The dashboard's Flows page lists each chain. The page of a chain shows its trigger and steps, with a link to each flow run that waits for a decision, next to its recent flow runs. Each flow run has a page with its steps and their runs. The `after` hook gets the first run in `KOMBINAT_FLOW_RUN`.

#### Approval

To read a result before the next routine works with it, add `approval: true`:

```markdown
---
name: release-notes
cwd: ~/projects/app
startsAfter: pr-review-sweep
approval: true
---
```

When a run of `pr-review-sweep` ends as `startsWhen` asks, `release-notes` does not start. The run waits for you on the page of its flow run, which the Inbox and the page of the chain link to, with its result and three choices:

- Approve starts `release-notes` with the result you approved and your note, if you write one, below its prompt. It waits while `release-notes` runs or all slots are taken.
- Ask for changes sends your note to the run of `pr-review-sweep`, which continues its session. It shows Revising while it works, and its newest answer is then the result you review. A `command` run has no session, so it cannot be asked.
- Decline starts nothing. The note is optional.

You can approve once the run is done, and only while `release-notes` is enabled. A run that waits for your decision is kept, whatever the run retention says. If you remove `approval` or change `startsAfter` while a result waits, that result is dropped and starts nothing.

Approval keeps a routine from starting by itself. It does not lock the routine: Run now, its schedule and its webhook still start it, and a program on the same machine can send the decision to the dashboard, see [Security](https://kombinat.tech/docs/security).

### Accounts

With a work and a personal Claude or Codex login, give each routine the one it should use, so home routines don't use up the work plan:

```bash
kombinat login personal                # signs in to Claude in ~/.claude-personal
kombinat login personal --agent codex  # signs in to Codex in ~/.codex-personal
```

Run it once in your routines folder, then add `account: personal` to a routine. It runs `claude` with `CLAUDE_CONFIG_DIR=~/.claude-personal`, or `codex` with `CODEX_HOME=~/.codex-personal`, and replies to its runs use the same login. An account name holds letters, digits, `.`, `_`, `@`, `+` and `-`, such as `work` or `me@example.com`. A run on an account that is not signed in, or whose login expired, fails and says how to sign it in. Kombinat never moves a routine to another account by itself.

Each account has its own plan. The dashboard's header shows how much of each is left, and its popover lists the limits of each account. A run waits only for the limit of its own account. Once routines run on more than one account, the Routines table and the routine's page show the account of each.

### Memory

With `memory: true`, a `claude` or `codex` routine keeps notes for its next runs, such as the issues it filed, how to sign in to the app and where to start next time. Kombinat adds the notes to the prompt of each run, and the agent ends its last message with the updated notes, which Kombinat saves. Replies to a run get the notes as they are now and can update them too.

The routine's Memory tab in the dashboard shows the notes and the run that changed them last. Edit them to tell the next run something, or Clear them to start fresh. If you save notes while a run is at work, your notes win over the ones that run ends with. The notes stay on this machine in `~/.kombinat/memory/<routine>.md`, not in git, and can be up to 20,000 characters.

### Metrics

A run's status says whether the agent finished, not what it got done. With `metrics`, each run also reports numbers that you name:

```yaml
metrics: pullRequests, issuesFiled
```

Kombinat asks the agent to end its last message with those numbers, saves them with the run and takes them out of the message. Say in the prompt what each one counts when its name does not.

- The run's page lists them, and the Insights page and the routine's page chart them per day and add them up over the last 7 or 30 days, next to the days before.
- The `after` hook and `kombinat run` get them as `metrics` in the run's JSON, and `GET /api/insights` the sums.
- A name holds letters, digits and `_` and starts with a letter. A routine has at most 12.
- A number that the agent left out, or a value that is not a number, is not saved. A run that failed before its last message has none.
- Replies to a run do not change its numbers.

### Agents

| Setting           | `claude`                                                                          | `codex`                                                        | `command` |
| ----------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------- | --------- |
| `model`           | default `claude-opus-5-5`                                                         | default from your Codex config                                 | -         |
| `fallbackModel`   | optional, see below                                                               | -                                                              | -         |
| `effort`          | `low`, `medium`, `high` (default), `xhigh`, `max`                                 | `minimal`, `low`, `medium`, `high`, `xhigh`                    | -         |
| `permissionMode`  | `auto` (default), `acceptEdits`, `dontAsk`, `bypassPermissions`, `plan`, `manual` | `read-only`, `workspace-write` (default), `danger-full-access` | -         |
| `maxBudgetUsd`    | optional                                                                          | -                                                              | -         |
| `maxBudgetTokens` | optional, such as `500k`, `2M` or `3000000`                                       | -                                                              | -         |
| `onUsageLimit`    | `wait` (default), `fail`                                                          | -                                                              | -         |
| `onAgentGiveUp`   | `succeed` (default), `fail`                                                       | -                                                              | -         |
| `command`         | -                                                                                 | -                                                              | required  |

- `claude` runs `claude -p`. Anything that needs approval is denied, and the run still succeeds. The dashboard marks such a run with how many actions were blocked, files it under Needs a look and lists each action with a rule that allows it, such as `Bash(git push *)`. Allow and continue resumes the session with those rules, for that reply only. To allow them in every run, add the rules to `permissions.allow` in `.claude/settings.json` in the routine's folder.
- `fallbackModel` is the model Claude switches to when `model` is not available, overloaded or fails, such as `claude-sonnet-5-5`. A comma-separated list is tried in order. The run's transcript says when it switched.
- `maxBudgetTokens` caps the tokens a run uses, counted as the dashboard counts them: input, output and cache. Kombinat stops the run after the model call that reaches it. A run can end over the budget by up to one call, since each call reads the whole conversation again. The run fails with the budget it reached and is not retried. Its next attempts and its turns after a usage limit share the budget, and each reply gets the whole budget. With `maxBudgetUsd` too, the run stops at whichever it reaches first.
- `onUsageLimit` says what a run does when it hits the 5-hour or weekly limit of the Claude plan. With `wait`, the run shows Waiting for limit, and a minute after the reset, or sooner when a later run of the same account and model succeeds, once a run slot is free, Kombinat continues its session where it stopped. The run's page has Continue now and Stop waiting, and its transcript marks the pause. With `fail`, the run fails at the limit.
- `onAgentGiveUp` says what a run does when Claude gives up because it could not do the job, for example when a query or a login failed and it stopped. With `succeed`, the default, the run succeeds with Claude's answer, as any run whose agent exits normally. With `fail`, Claude ends with a status next to its answer, through `claude -p --json-schema`, and when it gave up, the run fails with the answer as its error: the Inbox files it under Needs a look, the `after` hook gets `failed` and routines with `startsWhen: fails` start. It is not retried, since another attempt would meet the same problem.
- `codex` runs `codex exec`. `permissionMode` sets its sandbox.
- `command` runs any other CLI, for example `command: gemini --yolo`. It gets the prompt on stdin, and its output is the result.

A setting the agent does not support fails validation.

## ⏰ Scheduling

- On macOS, the installed daemon keeps the Mac awake while it is on power. On battery the Mac sleeps as usual, and a laptop with a closed lid can still sleep. macOS has a system-wide switch that turns sleep off, `sudo pmset -a disablesleep 1`, which Kombinat does not touch.
- If the Mac was asleep, each routine runs once for its latest missed time, up to 7 days back.
- A routine never runs twice at the same time, unless its `maxParallel` allows it. If it is still running at its next time, that time waits in its queue and starts once the routine is free. One time waits at most: a later time while one waits is skipped, and so is a time of a routine with a [`check`](https://kombinat.tech/docs/hooks#check), whose next time checks again. A run that waits for a usage limit to reset or for its next attempt counts as running, and so do the runs that wait in its queue.
- The scheduler starts a run only while fewer than 3 runs work. Run now, New run and a message to a run start at once, so more can work for a while. A run that waits for a usage limit or for its next attempt does not count toward this.
- To run a routine once at another time, such as tonight, open the menu next to Run now and pick a time, or press `L` in the terminal. The time is kept on this machine, not in the routine file. The run waits while the routine is still running, and the routine's page lists it with Cancel. After a sleep, missed one-time runs count as missed times: the routine runs once.
- To run a one-off task, press New run on the Runs page of the dashboard, write the prompt and pick a routine. The prompt runs once in that routine's folder, with its agent and settings, and the routine file stays as it is.

## 🪝 Webhooks

A routine with `webhook: true` also runs when another app, such as Linear or GitHub, sends it a request. The request body goes into the prompt, an optional `webhookGate` command checks and filters requests, and requests that arrive while the routine runs wait in a queue. The gate can also tie requests to a conversation, so that follow-ups, such as messages to a Linear agent, continue the run that the first request started. When the app cannot reach your machine, a `poll` command takes the webhook's place: it lists the app's items, and each new one starts a run. See [Webhooks](https://kombinat.tech/docs/runs/webhooks).

## 🎉 Updating

Merged changes to your routines go live within 5 minutes. To update Kombinat, bump `kombinat` in `package.json`, and the daemon installs it and restarts. See [Updating](https://kombinat.tech/docs/updating).

## 🔧 Configuration

| Variable                  | Default               | What                                   |
| ------------------------- | --------------------- | -------------------------------------- |
| `KOMBINAT_PORT`           | `7433`                | dashboard port                         |
| `KOMBINAT_STATE_DIR`      | `~/.kombinat`         | logs and history                       |
| `KOMBINAT_ROUTINES_DIR`   | `./routines`          | routine files                          |
| `KOMBINAT_MAX_CONCURRENT` | `3`                   | runs the scheduler lets work at once   |
| `KOMBINAT_TICK_SECONDS`   | `30`                  | how often the daemon checks routines   |
| `KOMBINAT_PULL_MINUTES`   | `5`                   | auto `git pull` interval, 0 to disable |
| `KOMBINAT_PULL_BRANCH`    | `main`                | branch the daemon pulls                |
| `KOMBINAT_KEEP_AWAKE`     | on when installed     | Mac stays awake on power, 0 to disable |
| `CLAUDE_BIN`              | `~/.local/bin/claude` | Claude Code binary                     |
| `CODEX_BIN`               | `codex`               | Codex binary                           |

Set them before `pnpm kombinat install`. They are saved in the launchd or systemd config.
