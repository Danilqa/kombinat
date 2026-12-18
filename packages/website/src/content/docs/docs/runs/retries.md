---
title: Retries and limits
description: Retry Kombinat runs that stop with an error, wait out Claude usage limits, and cap each run with a timeout and a dollar or token budget.
---

A run can stop before its agent is done: an error, a usage limit, a budget or a timeout. These settings decide what happens then.

## Settings

| Setting           | Default | Values                                    | Agents   |
| ----------------- | ------- | ----------------------------------------- | -------- |
| `retries`         | `0`     | `0` to `10`                               | all      |
| `timeoutMinutes`  | `55`    | minutes                                   | all      |
| `onUsageLimit`    | `wait`  | `wait`, `fail`                            | `claude` |
| `maxBudgetUsd`    | none    | dollars                                   | `claude` |
| `maxBudgetTokens` | none    | tokens, such as `500k`, `2M` or `3000000` | `claude` |

A setting the agent does not support fails validation. See [Agents](/docs/routines/agents) for the other agent settings.

## Retries

`retries` is how many more attempts a run gets when it fails or times out, 5 minutes apart:

```markdown
---
name: nightly-cleanup
schedule: '0 3 * * *'
cwd: ~/projects/app
retries: 2
---

Remove dead code that no test or page uses, and open a pull request.
```

With `retries: 2`, a run that stops with an error shows Retrying. A stream idle timeout counts, and so does a hang that hits `timeoutMinutes`. The run tries again 5 minutes later, up to 2 more times.

- The next attempt continues the agent's session where it stopped.
- Without a session, such as for `command` or after a failed `before`, it starts over with `before`.
- Each attempt gets the whole `timeoutMinutes`.

In the dashboard, you can start the next attempt at once or stop the retries.

A run is not retried when:

- it hits its `maxBudgetUsd` or its `maxBudgetTokens`
- it hits a usage limit
- its `cwd` or its agent is missing
- its agent gave up with [`onAgentGiveUp: fail`](/docs/routines/agents#onagentgiveup)

The [`after` hook](/docs/hooks#after) sees only how the last attempt ended. A run that waits for its next attempt counts as running, but takes no slot of the [concurrency limit](/docs/runs#concurrency-limit).

## Usage limits

`onUsageLimit` says what a `claude` run does when it hits the 5-hour or weekly limit of the Claude plan.

With `wait`, the default, the run shows Waiting for limit. Kombinat continues its session where it stopped, a minute after the reset, once a run slot is free. It continues sooner when a later run of the same account and model succeeds.

In the dashboard, you can continue the run at once, or stop waiting, which ends the run as `failed`.

With `fail`, the run fails at the limit.

Each [account](/docs/routines/accounts) has its own plan, and a run waits only for the limit of its own account. Queued runs of that account wait too, and start after the reset. A run that waits for a limit counts as running, but takes no slot of the concurrency limit. The time it waits does not count toward its `timeoutMinutes`.

## Budgets

A budget stops a `claude` run once it has spent a set amount.

- `maxBudgetUsd` caps the cost of a run in dollars.
- `maxBudgetTokens` caps the tokens a run uses, counted as input, output and cache tokens.

Kombinat stops the run after the model call that reaches `maxBudgetTokens`. A run can end over the budget by up to one call, since each call reads the whole conversation again. The run fails with the budget it reached and is not retried.

A run's next attempts and its turns after a usage limit share its budget. Each reply to a run gets the whole budget. With both settings, the run stops at whichever it reaches first.

## Timeout

`timeoutMinutes` stops a run after this many minutes of work, 55 by default. The run ends as `timed_out`, with the error "Killed after 55 minutes", or the number you set.

With `retries`, a run that timed out tries again, and each attempt gets the whole `timeoutMinutes`. The hooks have a separate limit of 3 minutes each, see [How hooks run](/docs/hooks#how-hooks-run).
