---
title: Hooks
description: Shell commands that run around a routine's agent, to skip idle runs, prepare a checkout or report the result.
---

Hooks are shell commands that run around a routine's agent. A check decides whether a scheduled run starts, `before` prepares the run and `after` reports how it ended.

## Settings

| Setting  | When it runs                                   | What it is for                           |
| -------- | ---------------------------------------------- | ---------------------------------------- |
| `check`  | At each scheduled time, before everything else | Skip the run when there is nothing to do |
| `before` | Before the agent starts                        | Update a checkout or start a service     |
| `after`  | Once the run has ended                         | Send the result or the failure somewhere |

```yaml
before: git pull --ff-only
after: notify-slack.mjs
```

All of them are optional. `routines/defaults.yaml` can give every routine the same `after`, see [Default after hook](#default-after-hook).

## How hooks run

- They run with `/bin/sh -c`.
- They have 3 minutes. After that, they are killed together with the processes they started.
- They get `KOMBINAT_REPO`, your routines folder.
- `scripts/` of your routines folder comes first on `PATH`, so a script there runs by its name.

## Check

`check` decides whether a scheduled run starts at all. A routine that watches for work, such as pull requests to review, often finds none. A cheap check then saves the agent's tokens:

```yaml
schedule: '*/15 9-18 * * 1-5'
check: n=$(gh pr list --search review-requested:@me --json number --jq length); echo "Waiting for review: $n"; [ "$n" -gt 0 ] || exit 78
```

It runs at each scheduled time in the routine's `cwd`, before the worktree, `before` and the agent. It runs with `/bin/sh -c` and the same 3 minutes, and gets `KOMBINAT_REPO`, `PATH` and `KOMBINAT_ROUTINE`.

| Exit code                     | Result                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `0`                           | The run starts. What the check printed is the first item of its transcript, as Check                                                                         |
| `78`                          | The run is skipped. No agent starts and no tokens are spent. The skip is kept with the reason "nothing to do" and the first 500 characters the check printed |
| Other, or more than 3 minutes | The run fails before its agent starts, so a broken check shows as a failed run. `after` still runs                                                           |

The check runs only at scheduled times. Every other way to start a run skips it. So a routine without a `schedule` can't have a check, and Kombinat refuses to load it.

## Before

`before` runs in the routine's `cwd` before the agent starts, for example to update a checkout or start a service. With `worktree: true`, both `before` and `after` run in the run's worktree instead, see [Worktrees](/docs/routines/worktrees).

If `before` exits with a code other than 0 or takes more than 3 minutes, the run fails. The agent does not start. With [`retries`](/docs/runs/retries#retries), the run tries again after 5 minutes, `before` first.

## After

`after` runs once the run has ended, for example to send its result or its failure somewhere. It runs after every run that ends as `succeeded`, `failed` or `timed_out`.

- A failed run includes one that never started its agent. Its `cwd` is missing, its agent binary is not found or `before` failed.
- It also includes one whose agent gave up with [`onAgentGiveUp: fail`](/docs/routines/agents).
- A run that waits for a usage limit to reset runs it once. That is when the run ends, after it continued or stopped waiting.
- A run with `retries` runs it once too, after its last attempt.

It does not run when the run is `aborted`. That means the runner itself stopped, for example when the Mac restarted. A scheduled time that was skipped has no run, so `after` does not run either.

It runs in the routine's `cwd`, or in your routines folder when `cwd` does not exist.

### Variables

| Variable              | Value                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `KOMBINAT_ROUTINE`    | The routine's name                                                                                    |
| `KOMBINAT_RUN_ID`     | The run's id, such as `hammer-1215-03122026`                                                          |
| `KOMBINAT_TRIGGER`    | `schedule`, `catch_up`, `manual`, `webhook`, `poll` or `chain`, see [Ways to start a run](/docs/runs) |
| `KOMBINAT_FLOW_RUN`   | The first run of its chain, as `<routine>/<run id>`. It is the run itself unless a chain started it   |
| `KOMBINAT_RUN_STATUS` | `succeeded`, `failed` or `timed_out`                                                                  |
| `KOMBINAT_REPO`       | Your routines folder                                                                                  |

### Input

On stdin it gets the finished run as one line of JSON. It is the same object that `kombinat run` prints. It holds `status`, `error`, `resultText`, `exitCode`, `costUsd`, `tokens`, `durationMs`, `startedAt`, `endedAt`, the [`metrics`](/docs/routines/metrics) it reported and the rest.

### Output

The run counts as running until the hook ends, so the routine does not start again in the meantime.

The hook's exit code and output never change the run's status. They are the last item of the run's transcript, as After hook.

## Default after hook

To give every routine the same `after` hook, put it in `routines/defaults.yaml`, next to the routine files:

```yaml
# Every routine without its own after posts its failures to Slack.
after: notify-slack.mjs
```

The file holds `key: value` lines and `#` comments, like a routine's frontmatter without the `---` lines. `after` is the only setting it can hold.

| Routine file    | After hook that runs                                                                 |
| --------------- | ------------------------------------------------------------------------------------ |
| No `after`      | The default, exactly as if its file said so: same folder, variables, input and limit |
| Its own `after` | Its own, instead of the default                                                      |
| `after: false`  | None                                                                                 |

The daemon reads the file with the routines, so a change applies from the next run, without a restart. A line that is not `key: value` stops the routines from loading, as a broken routine file does. `kombinat validate` also reports settings that it does not know or that cannot have a default.

## Post failures to Slack

1. Create an [incoming webhook](https://api.slack.com/messaging/webhooks) in Slack.
2. Add this script to the project:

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

3. Make it executable:

   ```bash
   chmod +x scripts/notify-slack.mjs
   ```

4. Make it the [default after hook](#default-after-hook), so every routine reports its failures, in `routines/defaults.yaml`:

   ```yaml
   after: notify-slack.mjs
   ```

The script stays quiet when the run succeeded. Otherwise it posts the routine, the status, the run id and the error. To report the failures of a few routines only, put the same line in each of their files instead.

Keep the webhook URL in a `KOMBINAT_` variable, such as `KOMBINAT_SLACK_WEBHOOK_URL`, so that the installed daemon gets it. See [Set them for the daemon](/docs/reference/environment#set-them-for-the-daemon).
