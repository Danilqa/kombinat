---
title: Agents
description: Run a routine with Claude Code, Codex or any other CLI, and the settings each agent supports.
---

The `agent` setting picks the program that runs a routine's prompt. It is `claude` for Claude Code, the default, `codex` for Codex, or `command` for any other CLI.

## Agent settings

| Setting           | `claude`                                                                          | `codex`                                                        | `command` |
| ----------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------- | --------- |
| `model`           | default `claude-opus-5-5`                                                         | default from your Codex config                                 | -         |
| `fallbackModel`   | optional, see [fallbackModel](#fallbackmodel)                                     | -                                                              | -         |
| `effort`          | `low`, `medium`, `high` (default), `xhigh`, `max`                                 | `minimal`, `low`, `medium`, `high`, `xhigh`                    | -         |
| `permissionMode`  | `auto` (default), `acceptEdits`, `dontAsk`, `bypassPermissions`, `plan`, `manual` | `read-only`, `workspace-write` (default), `danger-full-access` | -         |
| `maxBudgetUsd`    | optional, see [Budgets](/docs/runs/retries#budgets)                               | -                                                              | -         |
| `maxBudgetTokens` | optional, such as `500k`, `2M` or `3000000`                                       | -                                                              | -         |
| `onUsageLimit`    | `wait` (default), `fail`, see [Usage limits](/docs/runs/retries#usage-limits)     | -                                                              | -         |
| `onAgentGiveUp`   | `succeed` (default), `fail`, see [onAgentGiveUp](#onagentgiveup)                  | -                                                              | -         |
| `account`         | optional, see [Accounts](/docs/routines/accounts)                                 | optional                                                       | -         |
| `memory`          | optional, see [Memory](/docs/routines/memory)                                     | optional                                                       | -         |
| `command`         | -                                                                                 | -                                                              | required  |

A setting the agent does not support fails validation, such as `fallbackModel` on `codex`.

## claude

`claude` runs `claude -p` with your Claude Code login. Kombinat finds the binary at `~/.local/bin/claude`, or at the path in `CLAUDE_BIN`.

### Blocked actions

Anything that needs approval is denied, and the run still succeeds. Kombinat keeps each blocked action with a rule that allows it, such as `Bash(git push *)`.

- In the dashboard, you can allow the blocked actions. The session then resumes with those rules, for that reply only.
- To allow them in every run, add the rules to `permissions.allow` in `.claude/settings.json` in the routine's folder.

### fallbackModel

`fallbackModel` is the model Claude switches to when `model` is not available, overloaded or fails, such as `claude-sonnet-5-5`. A comma-separated list is tried in order. The run's transcript says when it switched.

### onAgentGiveUp

`onAgentGiveUp` says what a run does when Claude gives up because it could not do the job. For example, a query or a login failed and Claude stopped.

- With `succeed`, the default, the run succeeds with Claude's answer, as any run whose agent exits normally.
- With `fail`, Claude ends with a status next to its answer, through `claude -p --json-schema`. When it gave up, the run fails with the answer as its error.

A run that fails this way is like any failed run. The [`after` hook](/docs/hooks#after) gets `failed`, and routines with `startsWhen: fails` start. The run is not retried, since another attempt would meet the same problem.

## codex

`codex` runs `codex exec` with your Codex login. `permissionMode` sets its sandbox. Kombinat finds the binary as `codex` on the `PATH`, or at the path in `CODEX_BIN`.

## command

`command` runs any other CLI, such as `command: gemini --yolo`. It runs with `/bin/sh -c` in the routine's `cwd`.

```markdown
---
name: daily-summary
schedule: '0 9 * * 1-5'
cwd: ~/projects/app
agent: command
command: gemini --yolo
---

Summarize the commits of the last day.
```

- It gets the prompt on stdin, and its output is the result. Kombinat keeps the last 20,000 characters of the output.
- It gets `KOMBINAT_ROUTINE`, `KOMBINAT_RUN_ID` and `KOMBINAT_TRIGGER` in its environment.
- It has no session. A retry starts it over with `before`, and [approval](/docs/runs/approval) can't ask it for changes.
- It can't use `account` or `memory`.
