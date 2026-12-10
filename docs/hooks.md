# Hooks

A routine can run a shell command before its agent and another one after it:

```yaml
before: git pull --ff-only
after: notify-slack.mjs
```

Both run with `/bin/sh -c` and have 3 minutes, after which they are killed together with the processes they started. They get `KOMBINAT_REPO`, the folder with `routines/`, and its `scripts/` folder comes first on `PATH`, so a script there runs by its name.

## Check

`check` decides whether a scheduled run starts at all. A routine that watches for work, such as pull requests to review or new alerts, often finds none, and a cheap check spares the agent and its tokens:

```yaml
schedule: '*/15 9-18 * * 1-5'
check: n=$(gh pr list --search review-requested:@me --json number --jq length); echo "Waiting for review: $n"; [ "$n" -gt 0 ] || exit 78
```

It runs at each scheduled time in the routine's `cwd`, before the worktree, `before` and the agent, with `/bin/sh -c`, the same 3 minutes, `KOMBINAT_REPO`, `PATH` and `KOMBINAT_ROUTINE`.

- Exit 0 starts the run. The check is the first item of its transcript, "Check".
- Exit 78 skips the run, so no agent starts and no tokens are spent. The routine's page lists it under Skipped runs as "nothing to do", with the first 500 characters the check printed.
- Any other exit, or more than 3 minutes, fails the run before its agent starts, so a broken check shows in the Inbox instead of hiding work. `after` still runs.

Run now, runs scheduled once, webhooks and `kombinat run` start the agent without the check, since someone asked for that run. A routine with `schedule: manual` has no scheduled times, and Kombinat refuses to load it with a check.

## Before

`before` runs in the routine's `cwd` before the agent starts, for example to update a checkout or start a service. With `worktree: true`, both hooks run in the run's worktree instead, see [worktrees.md](worktrees.md). If it fails, exits with a non-zero code or takes more than 3 minutes, the agent does not start and the run fails. With [`retries`](../README.md#retries), the run tries again after 5 minutes, `before` first.

## After

`after` runs once the run has ended, for example to send its result or its failure somewhere. It runs after every run that ends as `succeeded`, `failed` or `timed_out`. A failed run includes one that never started its agent: the `cwd` is missing, the agent binary is not found or `before` failed. It also includes one whose agent gave up with [`onAgentGiveUp: fail`](../README.md#agents). A run that waits for a usage limit to reset runs it once, when it ends after it continued or stopped waiting. A run with `retries` runs it once too, after its last attempt.

It does not run when the run is `aborted`, which means the runner itself stopped, for example when the Mac restarted. A schedule time that was skipped has no run, so nothing runs either.

It runs in the routine's `cwd`, or in the folder with `routines/` when `cwd` does not exist, with these variables:

| Variable              | Value                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `KOMBINAT_ROUTINE`    | The routine's name                                                                            |
| `KOMBINAT_RUN_ID`     | The run's id, such as `hammer-1215-03122026`                                                  |
| `KOMBINAT_TRIGGER`    | `schedule`, `catch_up`, `manual`, `webhook`, `poll` or `chain`                                |
| `KOMBINAT_FLOW_RUN`   | The first run of its chain, as `<routine>/<run id>`: the run itself unless a chain started it |
| `KOMBINAT_RUN_STATUS` | `succeeded`, `failed` or `timed_out`                                                          |
| `KOMBINAT_REPO`       | The folder with `routines/`                                                                   |

On stdin it gets the finished run as one line of JSON, the same object that `kombinat run` prints: `status`, `error`, `resultText`, `exitCode`, `costUsd`, `tokens`, `durationMs`, `startedAt`, `endedAt`, the [`metrics`](../README.md#metrics) it reported and the rest.

The run counts as running until the hook ends, so the routine does not start again in the meantime. A hook that takes more than 3 minutes is killed. Its exit code and output never change the run's status. They show as the last item of the run's transcript, "After hook", in the dashboard and in the terminal.

## Default after hook

To give every routine the same `after`, such as a script that reports failures, put it in `routines/defaults.yaml`, next to the routine files:

```yaml
# Every routine without its own after posts its failures to Slack.
after: notify-slack.mjs
```

The file holds `key: value` lines and `#` comments, like a routine's frontmatter without the `---` lines. `after` is the only setting it can hold.

- A routine without `after` runs the default, exactly as if its file said so: same folder, variables, input and limit.
- A routine with its own `after` runs that one instead of the default.
- A routine with `after: false` runs no after hook at all.

The daemon reads the file with the routines, so a change applies from the next run, without a restart. A line that is not `key: value` stops the routines from loading, as a broken routine file does. `kombinat validate` also reports settings it does not know and settings that cannot have a default.

## Post failures to Slack

Create an [incoming webhook](https://api.slack.com/messaging/webhooks) in Slack, then add this script to the project and make it executable with `chmod +x scripts/notify-slack.mjs`:

````js
#!/usr/bin/env node
// scripts/notify-slack.mjs
const status = process.env.KOMBINAT_RUN_STATUS;
const url = process.env.KOMBINAT_SLACK_WEBHOOK_URL;
if (status === 'succeeded') process.exit(0);
if (!url) throw new Error('KOMBINAT_SLACK_WEBHOOK_URL is not set');

let input = '';
for await (const chunk of process.stdin) input += chunk;
const run = JSON.parse(input);
const lines = [`*${run.routine}* ended as \`${status}\`, run ${run.id}`];
if (run.error) lines.push('```', run.error.slice(-1500), '```');

const response = await fetch(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ text: lines.join('\n') }),
});
console.log(`Slack answered ${response.status}`);
if (!response.ok) process.exit(1);
````

Then make it the [default after hook](#default-after-hook), so every routine reports its failures, in `routines/defaults.yaml`:

```yaml
after: notify-slack.mjs
```

It stays quiet when the run succeeded, and otherwise posts the routine, the status, the run id and the error. To report the failures of a few routines only, put the same line in each of their files instead.

Keep the webhook URL in a `KOMBINAT_` variable, such as `KOMBINAT_SLACK_WEBHOOK_URL`: they are the only ones that `install` saves for the daemon.
