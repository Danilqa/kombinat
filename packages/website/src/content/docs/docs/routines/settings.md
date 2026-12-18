---
title: Settings
description: Every frontmatter setting of a routine file, with its default and its allowed values.
---

These are all the settings a routine file can hold in its frontmatter. Only `cwd` is required. `kombinat validate` reports any other setting as unknown, see [Check your files](/docs/routines/files#check-your-files).

## Basics

| Setting       | Default       | Values                                                 | What it does                                                  |
| ------------- | ------------- | ------------------------------------------------------ | ------------------------------------------------------------- |
| `name`        | the file name | lowercase letters, digits and `-`                      | The routine's name. It must match the file name.              |
| `description` | none          | text                                                   | A short line about what the routine does.                     |
| `cwd`         | required      | a folder, `~` for your home folder                     | Where the agent starts.                                       |
| `group`       | none          | lowercase letters, digits and `-`, not `all` or `none` | A name that the routines of one job share, such as `on-call`. |

## When it runs

| Setting       | Default    | Values                                          | What it does                                                                                                                      |
| ------------- | ---------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `schedule`    | none       | a 5-field cron in local time, or `manual`       | When the routine runs. Without one, or with `manual`, it runs only when something starts it. See [Schedule](/docs/runs/schedule). |
| `enabled`     | `true`     | `true`, `false`                                 | `false` turns the routine off but keeps the file. See [Turn a routine off](/docs/runs/schedule#turn-a-routine-off).               |
| `webhook`     | `false`    | `true`, `false`                                 | Lets other apps start the routine with a request. See [Webhooks](/docs/runs/webhooks).                                            |
| `webhookGate` | none       | a shell command                                 | Checks and filters the requests. Needs `webhook: true`. See [Gate](/docs/runs/webhooks#gate).                                     |
| `poll`        | none       | a shell command                                 | Lists items, and each new item starts a run. See [Polling](/docs/runs/polling).                                                   |
| `pollMinutes` | `5`        | a whole number, 1 or more                       | How often `poll` runs. Needs `poll`.                                                                                              |
| `startsAfter` | none       | a routine name                                  | The routine whose runs start this one, with their result. See [Chains and flows](/docs/runs/chains).                              |
| `startsWhen`  | `succeeds` | `succeeds`, `fails`, `finishes`, `has-findings` | How a run of `startsAfter` must end to start this one. Needs `startsAfter`.                                                       |
| `approval`    | `false`    | `true`, `false`                                 | Waits until you approve the result of the run before. Needs `startsAfter`. See [Approval](/docs/runs/approval).                   |

## How it runs

| Setting          | Default   | Values                                  | What it does                                                                                     |
| ---------------- | --------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `agent`          | `claude`  | `claude`, `codex`, `command`            | The agent that runs the prompt. See [Agents](/docs/routines/agents).                             |
| `account`        | `primary` | an account name                         | The login the agent runs on. `claude` and `codex` only. See [Accounts](/docs/routines/accounts). |
| `model`          | per agent | a model name                            | The model. `claude` and `codex` only.                                                            |
| `fallbackModel`  | none      | a model name, or a comma-separated list | The model Claude switches to when `model` is not available. `claude` only.                       |
| `effort`         | per agent | per agent                               | The model's effort level. `claude` and `codex` only.                                             |
| `permissionMode` | per agent | per agent                               | Claude's permission mode, or the sandbox of Codex. `claude` and `codex` only.                    |
| `command`        | none      | a shell command                         | The CLI to run. Required for `command`, and only for it.                                         |
| `worktree`       | `false`   | `true`, `false`                         | Gives each run a git worktree of its own. See [Worktrees](/docs/routines/worktrees).             |
| `runs`           | `1`       | 1 to 20                                 | How many runs each start makes. See [Several runs](/docs/runs/several-runs).                     |
| `maxParallel`    | `1`       | 1 to `runs`                             | How many of those runs work at once.                                                             |

[Agents](/docs/routines/agents) lists the defaults and values of each agent.

## Hooks

| Setting  | Default                             | Values                      | What it does                                                                                                                 |
| -------- | ----------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `check`  | none                                | a shell command             | Runs before each scheduled run. Exit 0 starts the run, exit 78 skips it. Needs a `schedule`. See [Check](/docs/hooks#check). |
| `before` | none                                | a shell command             | Runs before the agent. If it fails or takes more than 3 minutes, the run fails. See [Before](/docs/hooks#before).            |
| `after`  | the one in `routines/defaults.yaml` | a shell command, or `false` | Runs last, whatever the outcome. `false` turns off the default. See [After](/docs/hooks#after).                              |

## Limits

| Setting           | Default   | Values                                    | What it does                                                                                                              |
| ----------------- | --------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `timeoutMinutes`  | `55`      | minutes                                   | Stops the run after this time.                                                                                            |
| `retries`         | `0`       | 0 to 10                                   | How many more attempts a failed or timed-out run gets, 5 minutes apart.                                                   |
| `maxBudgetUsd`    | none      | dollars                                   | Stops the run at this cost. `claude` only.                                                                                |
| `maxBudgetTokens` | none      | tokens, such as `500k`, `2M` or `3000000` | Stops the run at this many tokens. `claude` only.                                                                         |
| `onUsageLimit`    | `wait`    | `wait`, `fail`                            | What a run does at the limit of the Claude plan. `claude` only.                                                           |
| `onAgentGiveUp`   | `succeed` | `succeed`, `fail`                         | What a run does when Claude gives up on the job. `claude` only. See [onAgentGiveUp](/docs/routines/agents#onagentgiveup). |

See [Retries and limits](/docs/runs/retries) for how they work.

## Extras

| Setting   | Default | Values                                | What it does                                                                                              |
| --------- | ------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `memory`  | `false` | `true`, `false`                       | Keeps notes that carry over between runs. `claude` and `codex` only. See [Memory](/docs/routines/memory). |
| `metrics` | none    | names separated by commas, at most 12 | The numbers each run reports, such as `pullRequests, issuesFiled`. See [Metrics](/docs/routines/metrics). |
