# Domains

A domain is the top path of an API request, or a type that several domains share:

- API paths: `/api/routines` is routine, `/api/runs` is run, `/api/calendar` is calendar, `/api/status` and `/api/events` are daemon, `/api/settings` is settings, `/api/agents` is agent, `/api/releases` is release, `/api/inbox` is inbox, `/api/insights` is insights and `/api/approvals` is approval.
- Shared types: transcript, scheduler (skips), webhook (webhook calls) and template (the ready routines of New routine). The templates ship in the code, so template has no API path: adding a routine from one is `POST /api/routines` of routine.

`calendar`, `insights` and the status part of `daemon` are views: each is built from the other domains for one API path and has no state of its own.

A domain lives in up to five folders with the same name. Two of them are its halves:

- `packages/domains/<domain>`, this package: what every app needs, in pure TypeScript. The daemon, the TUI, the web app and e2e all import it.
- `packages/cli/src/domains/<domain>`: how the daemon does it, with files, child processes and config.

The dashboards and the demo site show a domain from the other three: `packages/web-app/src/domains/<domain>` holds its React Query hooks and components, `packages/tui/src/domains/<domain>` what the terminal draws, and `packages/website/src/domains/<domain>` what only the demo site shows, such as the changelog of release.

## Map

| Domain         | Shared half                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Daemon half                                                                                                                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **agent**      | `AgentName`, `SessionId`, `AccountName`, `AgentOption`, `PlanUsage`, agent and account labels, Claude's models, accounts in use, the request for the agents of this machine, and `plan-usage.ts`: the usage limit kinds and their labels, the current limits, the most used one and the share left                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | claude, codex and command adapters, registry, settings validation, `AgentTask`, plan usage storage, the agents and models this machine has                                                                        |
| **transcript** | item schemas and types, the usage limit wait and the retry that run records share, message source, preview rule, the folder the agent works in, subagent check, tool input, result and search match count, empty, result, hook, message source, usage limit pause and retry labels                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | none                                                                                                                                                                                                              |
| **run**        | `RunRecord`, `RunId`, `QueuedRun`, requests, `makeRunRecord`, and a file per concept: `status.ts` the active, waiting, ended and failed rules, duration, status, trigger, attempt and retry labels and the countdown of a wait, `outcome.ts` whether an ended run needs a look, has findings or is quiet and its summary line, `messages.ts` the continue and message rules and what a message answers, `blocked-actions.ts` with what allowing them answers, `worktree.ts` the worktree branch, changes label and checkout folder and what removing it answers, `wait-action.ts` what a wait action answers, `runs-page.ts` cursor pages, search and the excerpt of a found run, `retention.ts` expired runs, `tokens.ts`, `metrics.ts`, `run-id.ts` new ids, `run-key.ts` the `<routine>/<id>` of a run, whether it is a first run and the key of its flow run, `export.ts` the Markdown export, and `secrets.ts` the secrets it hides and their label                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | runner, the launcher that starts and tracks runs from the daemon, replies, hooks, usage limit waits, retries, worktrees, queued runs, record storage with orphan reconciliation, event log, transcript, retention |
| **approval**   | `ApprovalId`, `ApprovalRecord`, `Approval`, requests, `decision.ts` what approving, asking for changes and declining answer and the message that asks for changes, `records.ts` a new request, a decision, the run an approval started, the approvals that stay and the flow run an approval belongs to, `answer.ts` the newest answer of the run under review and the error of its last reply, and `labels.ts` the state of an approval and its label                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `approvals.json` storage, the newest answer of the run under review, the runs that waiting approvals keep from the retention, and in the scheduler the requests of the tick and the approved starts               |
| **scheduler**  | `Skip`, `SkipReason`, `SchedulerState`, `OneTimeRun`, skip label, run later presets, one-time run rules, the next run of a routine, the planned starts of a range                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | tick loop, checks, chains, `scheduler.json` and `one-time-runs.json` storage                                                                                                                                      |
| **routine**    | `RoutineName`, `RoutineSummary`, `RoutineDetail`, `RoutineMemory`, requests, the request that adds a routine from a template, the webhook path, the unknown and disabled routine errors, `summary.ts` the summary from the settings and the state, the decisions of `start-run.ts`, `one-time-runs.ts` and `queue.ts`, `memory.ts` the decision of saving notes, memory labels and changed lines, the schedule label and the error of a schedule that is neither a cron nor manual, whether the account shows, the webhook or poll label, `name.ts` a free name, what is wrong with a name and the error of a name that is taken, `search.ts` what a search finds, `ChainCondition`, and `chain.ts`: the chain of a routine, the routines that start after it, loops, whether a run meets a condition and its label, groups and their labels, whether it has a webhook or a poll, retry, run count, queue pace and budget labels, `flows.ts` the flows of chains, finding one, their stages and approvals, `flow-labels.ts` the trigger, the step notes and the steps line of a flow, `flow-runs.ts` the flow runs, one pass each through a flow, all of them or those of the card, finding one and the order that puts those waiting for a decision first, `flow-run-links.ts` where a flow run starts and the runs and approvals that join it, `flow-run-state.ts` their state, the approval and run each shows, the state label and the title, and `flow-run-stages.ts` the stages of a flow run | file parsing, validation with chain problems, defaults, loading, files from templates, memory storage and its prompt                                                                                              |
| **template**   | `RoutineTemplateId`, `RoutineTemplate`, `templates.ts`: the ready routines of New routine, their categories and finding one, `utils.ts`: the category and need labels, whether a template can use an agent, the model it starts with on an agent, the models to choose from and the hint of the model, `constants.ts`: the error when a template cannot use an agent, and `add-routine.ts`: what adding a routine from a template answers, its schedule and agent checks among them                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | none, `cli/src/domains/routine/templates.ts` writes a routine file from a template                                                                                                                                |
| **calendar**   | a view of runs and planned starts: `CalendarEntryId`, entry schemas and types, `getCalendar`, `buildCalendar`, the range a request may ask for, planned lengths and costs, entry title, status and overlap labels, overlap count, `getPlanForecasts` and `buildPlanForecasts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | none, `cli/src/api/calendar.ts` serves `buildCalendar` and `buildPlanForecasts`                                                                                                                                   |
| **insights**   | a view of runs: `Insights`, the period, `getInsights`, `buildInsights`, counts of finished and failed runs, metric sums, change label, and `metric-bars.ts`: the bars of a metric's days                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | none, `cli/src/api/insights.ts` serves `buildInsights`                                                                                                                                                            |
| **daemon**     | the status, a view of agents, routines and runs: its schema, `getDaemonStatus`, `watchDaemonChanges`, health, disk and CPU rules, the limits of each account                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | none, `cli/src/api/daemon.ts` builds the status                                                                                                                                                                   |
| **webhook**    | `WebhookCall`, `WebhookCallId`, size, queue position, poll interval, call status and outcome labels, expired calls                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | gate, conversations, call log, polling, and receiving: start, continue, queue, ignore or reject                                                                                                                   |
| **settings**   | `Settings`, defaults, retention options and labels, requests, what an update answers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `settings.json` storage                                                                                                                                                                                           |
| **release**    | `ReleaseVersion`, `ReleaseUpdate`, requests, GitHub releases and the changelog with their images, newer releases, the offered release                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | the check of GitHub with its cache, and `releases.json` storage of the skipped version                                                                                                                            |
| **inbox**      | `InboxState`, `NotifyLevel`, requests, `unread-runs.ts`: unread runs, marking runs read and what that answers, `groups.ts`: groups and their labels, and `notifications.ts`: notify levels, what a notify level answers, the runs they notify of and notification texts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `inbox.json` and `notifications.json` storage                                                                                                                                                                     |

Not domains:

- **cron** is a generic engine in `utils/cron.ts`. A schedule is a value of a routine.
- **connect, init, keep-awake, live-updates, login, machine-usage, readme, self-update and service** are features of the cli, in `cli/src/features/`. init holds the example routines. service picks launchd on macOS and systemd on Linux, and live-updates watches the routines and state folders for `/api/events`.
- **api** is the one folder of this package that is not a domain: `api/routes.ts` puts the `routes.ts` of every domain into one table, which the daemon and the demo answer. It sits after every domain in the order, and no domain imports it.
- **The handlers of the routes and the read models** belong to the cli's `src/api/`, one file per domain, and `server.ts` serves them. The demo site answers the same table in `website/src/demo-api/`.

## Definitions

### agent

The CLI program that does a run's work:

- `claude`: Claude Code, `claude -p` with stream-json output;
- `codex`: `codex exec --json`;
- `command`: any shell command, run with `/bin/sh -c`, with plain-text output.

Every agent gets the prompt on stdin. An agent decides which routine settings it accepts and their defaults, where it keeps a login, how its process starts unattended, how its output becomes run updates and transcript items, and how its session is resumed: `claude --resume <id>`, `codex resume <id>`, none for command. Claude and Codex use the subscription login, so their API key variables are removed from the environment.

`AgentName` is shared by routine and run.

`GET /api/agents` lists `claude` and `codex` as this machine has them, for the forms that offer a choice: `isInstalled` says whether the daemon finds the binary, and `models` are the ones to choose from. Claude Code keeps no list of its models, so Claude gets the fixed list in `agent/constants.ts`. Codex gets the models in `models_cache.json` of its home folder, without the hidden ones. Both also get the models this machine's routines already use.

#### Accounts

A routine's `account` names the login its agent runs on, `AccountName` in `agent/ids.ts`. Without it, or with `account: primary`, the routine runs on the machine's own login, which is `null` everywhere.

- Claude runs with `CLAUDE_CONFIG_DIR=~/.claude-<account>` and Codex with `CODEX_HOME=~/.codex-<account>`, its runs, replies and hooks too. `command` does not support it.
- `kombinat login <account>` runs `claude auth login`, or `codex login` with `--agent codex`, with that variable, after it creates the folder.
- A run whose account the agent reports as signed out (`claude auth status`, `codex login status`) fails in preflight with how to sign it in, and is not retried.
- The run record keeps its `account`, and a reply resumes the session on it, since the session lives in that folder, whatever the routine names now. The resume command starts with the variable, such as `CLAUDE_CONFIG_DIR=~/.claude-work claude --resume <id>`.
- The plan usage of each account is `<state dir>/plan-usage/claude.<account>.json`, and the primary one's `claude.json`.
- The name starts with a letter or digit and holds only letters, digits, `.`, `_`, `@`, `+` and `-`, at most 64 characters, so that it is safe in a folder name and a shell word.

### transcript

An agent-independent view of a run's event log, ready to display: `{ eventCount, items }`. An item is one of:

- `hook`: the [check](#checks), a failed [webhook poll](#polling), the before or the after hook, with its phase, command, exit code and output;
- `init`: the session start;
- `model-fallback`: the agent switched from one model to another, with the reason when it gave one;
- `usage-limit`: the run stopped at a usage limit and waited, see [Waiting out a usage limit](#waiting-out-a-usage-limit);
- `retry`: an attempt stopped with an error and the run waited for the next one, see [Retrying after an error](#retrying-after-an-error);
- `text`: assistant text;
- `message`: a message sent to the run from the dashboard or a webhook, with its source, see [Continuing a run](#continuing-a-run);
- `tool`: a tool call with its input, a preview, and a result that is `null` while the call is pending;
- `result`: the outcome. With `onAgentGiveUp: fail`, it holds the `result` of Claude's answer and is an error when its `status` is `failed`, and the `StructuredOutput` tool call that carried the answer is left out.

The preview is the first line of the input, at most 160 characters. `isSubagent` marks items produced inside a subagent.

### run

One execution of a routine by its agent. The scheduler, Run now, webhooks and [chains](#chains) start each run as a detached `kombinat run <name>` process, and `kombinat run <name>` in a terminal runs one in the foreground.

1. Preflight checks that the routine's `cwd` exists. With `worktree: true`, it adds a [worktree](#worktrees) for the run, in which the hooks and the agent then start instead of `cwd`, and fails the run when it cannot. Then it checks that the agent binary is found.
2. The optional before hook runs with `/bin/sh -c` in `cwd`, with a 3-minute limit after which it is killed with the processes it started, `KOMBINAT_REPO` set to the project folder (the one with the `package.json`), and its `scripts/` first on `PATH`. A failure, a non-zero exit or the limit fails the run.
3. The agent is spawned. Only now is the record first written, as `running` with the agent's `pid` and the runner's `runnerPid`. Each stdout line is appended to the event log and can update the record.
4. A run that outlives `timeoutMinutes` gets SIGINT, then SIGTERM 60 s later, and ends as `timed_out`. Otherwise it ends as `succeeded` when the agent exits with 0 and reported no error, and as `failed` when it did not. With `onAgentGiveUp: fail`, Claude answers through `--json-schema` with a `status` of `succeeded` or `failed` and a `result`: the result is the run's result text, and a `failed` status, the agent giving up, is an error, the result too. With `retries`, a failed or timed out run can get another attempt first, see [Retrying after an error](#retrying-after-an-error).
5. The optional after hook runs once the outcome is known, whatever it is, a failed preflight or before hook included. It runs with `/bin/sh -c` in `cwd`, or in the project folder when `cwd` does not exist, with the before hook's 3-minute limit, `KOMBINAT_REPO` and `PATH`, plus `KOMBINAT_ROUTINE`, `KOMBINAT_RUN_ID`, `KOMBINAT_TRIGGER`, `KOMBINAT_FLOW_RUN`, the `<routine>/<id>` of the first run of its [flow run](#flow-runs), and `KOMBINAT_RUN_STATUS`. It gets the finished record on stdin as one line of JSON. Its outcome is appended to the event log as an `after_hook` line and never changes the run.

Invariants:

- A failed preflight or before hook writes a finished `failed` record at once, or, with an after hook, a `running` record until the hook ends. Until the agent is spawned there is no record, so the daemon remembers each run it starts and counts it as running until its record appears, for at most 4 minutes.
- A record still marked `running`, `waiting` or `retrying` whose agent and runner are both gone becomes `aborted` the next time runs are listed. The runner outlives its agent, since it writes the log and the result after the agent exits. An aborted run gets no after hook, because its runner is gone.
- With an after hook, the run stays `running` until the hook ends: the runner writes the record as `running` with its own pid, waits until the event log is written, runs the hook, appends its line and only then writes the finished record, the one the hook got. So the routine does not start again while its after hook runs, and the hook's line is in the log when a client sees the run end.
- The id is a word from `RUN_ID_WORDS`, then the local time as `HHmm` and the local date as `DDMMYYYY`, such as `hammer-1215-03122026`. In `unique-run-id.ts`, the daemon skips the ids that a file of the routine's runs or a queued run already has, and the ids it gave out in that minute, to any routine. Once every word is taken, the word gets a number, such as `hammer2-1215-03122026`. A `kombinat run` in a terminal is its own process and does not see the ids the daemon gave out, so it can pick the id of a run the daemon starts in the same minute before that run writes its first file. Nothing reads the time from an id, so older ids such as `20261006T110000Z-k3x9` keep working, and runs sort by `startedAt`, never by id.
- The record is `<state dir>/runs/<routine>/<id>.json` and the event log `<id>.jsonl` next to it. This layout is a compatibility contract.
- A webhook run's request body waits in `<id>.payload` next to them until the run starts: the daemon writes it and starts the run with `--run-id <id>`, and the runner deletes it and adds the body after the prompt in a code fence, before the routine's [memory](#memory). The item of a [poll](#polling) run waits and is added the same way, called the new item of a poll.
- A run started for a webhook [conversation](#conversations) keeps its key in `conversation`, passed as `--conversation=<key>`. Other runs have `null`.
- A run that a [chain](#chains) or an [approval](#approval) started keeps the run it started after in `startedAfter` and the first run of its [flow run](#flow-runs) in `flowRun`, each `{ "routine", "id" }`, passed as `--started-after=<routine>/<id>` and `--flow-run=<routine>/<id>` and written from the first write of the record. Other runs, and records written before the fields, have `null` in both. `run-key.ts` writes and reads the `<routine>/<id>` form.
- A run of a routine with [`metrics`](#metrics) keeps the numbers it reported in `metrics`, by their names. Other runs have `null`.
- The transcript is built from the event log: the hook lines become `hook` items, the check first, then the before hook, and the after hook last, and the agent turns the other lines into items.
- With a run retention set, the daemon deletes the record and event log of each run that is not active and started longer ago than that, except the newest run of each routine. It does so when it starts, every hour and when the retention changes.
- `GET /api/runs` answers a page of runs, newest first by `startedAt`, then routine and id, with `nextCursor` and `total`. `routine` limits it to one routine and answers 404 when there is no such routine, a page holds 50 runs, and `cursor` is an opaque token for the run a page ends with, so the next page starts right after that run even when new runs arrive above it. `flowRun=<routine>/<id>` limits it to the runs of one [flow run](#flow-runs): the run with that key and every run whose `flowRun` names it. A `cursor` or a `flowRun` that it cannot read answers 400.

#### Metrics

The numbers a run reports about its work, in `metrics.ts`. A routine's `metrics` names them, at most 12 names of letters, digits and `_` that start with a letter, separated by commas.

1. The runner adds to the end of the prompt, after the routine's [memory](#memory), how to report them: one JSON object with those names as keys, between a `<run-metrics>` line and a `</run-metrics>` line at the end of the last message.
2. When the run ends, the runner takes the last such block out of the result text and saves, in the routine's order, each named key whose value is a finite number as the record's `metrics`. Other keys and values are dropped, and a run with no number left has `null`.
3. The transcript shows the agent's messages without the block, as it does with the memory block.

Invariants:

- A routine without `metrics` gets no such prompt, and its result text keeps a block the agent wrote anyway.
- A reply does not change the run's `metrics`.
- The routine summary lists the names in `metrics`, and [insights](#insights) sums the numbers.

#### Worktrees

A routine with `worktree: true` runs each time in a git worktree of its own, in `worktree.ts`, so its agent never changes the checkout in `cwd`:

1. The worktree starts from the branch `origin/HEAD` points to, fetched first for at most 10 s, or as last fetched when the fetch fails. Without `origin/HEAD` it starts from the checkout's `HEAD`. It is `<state dir>/worktrees/<routine>/<id>`, on a new branch `kombinat/<routine>-<id>`, and the agent starts in the folder of `cwd` inside it.
2. The record keeps it in `worktree`: the branch, the folders, the base, `changes` and `state`. `changes` counts the files that differ from the base, committed or not, the run's commits and the files that are not committed, and lists the first 50 files, since every list of runs carries them. They are read once the agent is done, before the after hook, and again after it and after each reply.
3. After the after hook, a worktree with no commits and no changes is removed with its branch: `state` is `discarded`. Otherwise it stays `present`.
4. `POST /api/runs/<routine>/<id>/worktree/remove` removes the folder and keeps the branch: `state` becomes `removed`. It answers 404 for a run without a worktree and 409 while the run is active or when the worktree has changes that are not committed.
5. A reply first adds a missing worktree again at the same folder, on its branch, or from the base when the branch is gone, since the agent resumes its session where it ran.

Invariants:

- A worktree removed outside Kombinat reads as `removed` once its run is not active.
- Retention removes the worktree of each run it deletes, unless it has changes that are not committed, and keeps the branch.
- The checkout's working tree, index and branch never change. Only its remote branch is fetched.

#### Tokens

A run's `tokens` are the input, output, cache write and cache read tokens its agent reported, `null` for a command, a run that has not reported them yet and the records written before runs saved them.

- Claude reports them in the result of each process, in `modelUsage` for every model of the session, subagents included, or in `usage` for the main one. Codex reports the session's total so far with each `turn.completed`, its cached input counted inside its input, so the latest one counts and the cache read is taken out of the input.
- The turns of a session that continued after a usage limit add up, like its cost. Replies keep the run's tokens, as they keep its cost.
- Claude also streams the usage of each call with its message, a subagent's too. Each count of a process is the larger of its result's and the sum of its streamed calls, each call counted once: a result leaves out a call that a stop cut short, or is missing when the process was killed, and a streamed call misses its last output tokens.
- A routine's `tokenUsage` sums its runs that started today or in the 6 days before, in the daemon's time zone, and reported tokens: their count, the counts, the total of each day and the routine's share of the total of all routines. It is `null` without such runs.

A routine's `maxBudgetTokens` caps a run's total of all four. Claude has no flag for it. The runner adds up the usage of each message as Claude streams it and stops the process the way a timeout does once the total reaches what the run has left. A run can end over the budget by up to one call, which reads the whole conversation again. Such a run fails with `Reached the budget of <tokens> tokens. Raise maxBudgetTokens in the routine to give its runs more.` and is not retried. Its next attempts and its turns after a usage limit get what is left of the budget, and each reply gets the whole budget, as each gets the whole `maxBudgetUsd`. Codex does not support it, since it reports tokens only when its turn ends.

#### Waiting out a usage limit

A Claude run whose agent stops at the 5-hour or weekly limit of the plan waits for the reset and continues, unless its routine sets `onUsageLimit: fail`. In `usage-limit.ts`:

1. The agent stopped at a limit when the last message of its process is the synthetic one that Claude Code marks `rate_limit` and its last `rate_limit_event` is `rejected` with a reset time. The reset must be in the future and at most 8 days away, and the run must have a session, or the run ends as it would have.
2. The runner appends `{"type":"usage_limit_wait","limit":"session","stoppedAt":"…","continuesAt":"…"}` to the event log and writes the record as `waiting`, with its own pid and the wait in `usageLimit`. Its `continuesAt` is 1 minute after the reset, which the server keeps by its own clock.
3. It reads `<id>.wait` next to the record every second. From `continuesAt`, or earlier once a run of the same agent, account and model that started after `stoppedAt` has succeeded, the scheduler writes `continue` there at each tick while fewer runs are at work than the concurrency limit, counting the runs that started and have no record yet, oldest run first and after the routines that are due. When the scheduler has not ticked for two of its tick intervals, counted in polls so that a computer that slept does not count, the runner continues by itself from `continuesAt`, such as for `kombinat run` with no daemon. `POST /api/runs/<routine>/<id>/wait/continue` and `/wait/stop` write it too, whatever the slots, and answer 409 when the run is not `waiting` or `retrying`.
4. It appends `{"type":"usage_limit_end","at":"…","outcome":"continued"}`, or `"stopped"`. Continued, the run is `running` again and resumes the session with a note that the limit reset, without its before hook, for the time left of `timeoutMinutes`: the wait does not count. Its turns, cost and duration add up. Stopped, the run ends as `failed` with the agent's error.

Invariants:

- A waiting run is active, so its routine does not start again, but it takes no part of the concurrency limit and of the status's running count.
- The after hook runs once, when the run ends.
- In the transcript, each wait is a `usage-limit` item in the place of the result that the limit cut short, and the continued session follows it without its session start, keyed under `resume-<n>`.

#### Retrying after an error

A routine with `retries: <n>`, from 0, the default, to 10, gives a run up to n more attempts when one fails or times out, in `retry.ts` and the runner:

1. An attempt is retried when it ended as `failed` or `timed_out`, unless its `cwd` or agent binary is missing, the agent stopped at its budget (Claude's `error_max_budget_usd` result), Kombinat stopped it at its token budget, a usage limit stopped it, the user stopped waiting for a usage limit, or the agent gave up with `onAgentGiveUp: fail`. A failed before hook is retried.
2. The runner appends `{"type":"retry_wait","attempt":2,"attempts":3,"error":"…","stoppedAt":"…","continuesAt":"…","continuesSession":true}` to the event log and writes the record as `retrying`, with its own pid and the same object in `retry`. `attempt` is the next attempt, `attempts` all of them, `error` why the last one stopped, and `continuesAt` 5 minutes after the stop.
3. It waits as for a usage limit: on `<id>.wait`, written by the scheduler from `continuesAt` while a slot is free, by `POST /api/runs/<routine>/<id>/wait/continue` and `/wait/stop`, or by the runner itself when the scheduler does not tick.
4. It appends `{"type":"retry_end","at":"…","outcome":"retried"}`, or `"stopped"`. Retried, the run is `running` again and keeps `retry`. With a session that its agent resumes, the next attempt continues it with a note that an error stopped the last attempt, without the before hook: `continuesSession` is true. Without one, such as for `command` or after a failed before hook, it starts over with the before hook and the prompt. Each attempt gets the whole `timeoutMinutes`, and the turns, cost, duration and tokens add up. Stopped, the run ends as the attempt did.

Invariants:

- A retrying run is active, so its routine does not start again, but it takes no part of the concurrency limit and of the status's running count, like a waiting run.
- The after hook runs once, when the last attempt ends, and the inbox and notifications see only that end.
- A retrying run whose runner is gone becomes `aborted` without `retry`, since the attempt it waited for never started.
- In the transcript, each retry is a `retry` item in the place of the result of the attempt that stopped. The next attempt follows it under `resume-<n>`, without its session start when it continued the session, and with its before hook when it started over. Before hooks show in the attempt that ran them.
- Older records have no `retry`.

#### Blocked actions

A Claude run is `claude -p` with nobody to answer a permission prompt. Claude Code denies every call that needs approval and goes on without it. The process still exits with 0. A run's `blockedActions` lists these calls, each with its tool, the preview of its input and the rules that would allow it in a `permissions.allow` list.

- Claude reports the denials of each process in `permission_denials` of its result. The processes of a run add up: after a usage limit and after each reply, without the same tool and preview twice, also when one process tried it twice.
- The rules come from `agent/claude-rules.ts`: a shell command gets `Bash(<name> <subcommand> *)` for each of its commands that needs approval, such as `Bash(git push *)` or `Bash(gh pr create *)`, a file tool `Edit(//<folder>/**)` or `Read(//<folder>/**)`, a fetch `WebFetch(domain:<host>)` and any other tool its name. When the reason Claude Code gave the agent says a command reached outside the working folders, the command also gets `Edit(//<folder>/**)`, or `Read(//<folder>/**)` for a command that only reads, since a `Bash` rule alone does not let it out.
- The inbox files a run with blocked actions under Needs a look, whatever its status.
- `POST /api/runs/<routine>/<id>/blocked/allow` continues the run as a message does, with a message that lists the rules and the rules in its `allowedTools`. The reply gets them with `--allowedTools`, for its session only. The run keeps its `blockedActions` while the reply works. Once the reply succeeds, they become what the reply was still blocked from. A reply that fails, such as one whose session is gone, leaves them as they were, so they can be allowed again. It answers 409 for a run without blocked actions, without a resume command or whose routine is running.
- Older records have none.

#### Continuing a run

A finished run whose agent resumes sessions, the one with a resume command, can be continued: `POST /api/runs/<routine>/<id>/messages` with `{ "text": "…" }`.

1. The daemon answers 400 for a blank text, 409 for a run without a resume command and 409 while the routine is running, then appends `{"type":"message","text":"…","source":"dashboard"}` to the event log. A webhook [conversation](#conversations) sends messages the same way, with `"source":"webhook"`, and waits in the queue instead of a 409.
2. It starts a detached `kombinat reply <routine> <id>` and writes the record with its pid as `replyPid`, so the run counts as replying from the start.
3. The reply resumes the session with the last message of the log in the routine's `cwd`, told whether it came from the dashboard or a webhook, with its settings and timeout but without its hooks: `claude -p --resume <id>` or `codex exec … resume <id> -`. Its lines go to the same event log. A failure the agent did not report itself is appended as `{"type":"reply_error","error":"…"}`.
4. It writes the record back with `replyPid` null, and the session id and resume command the reply reported. The status, times, result and cost stay those of the run.

Invariants:

- A run is active while it is `running`, `waiting` or `retrying` or has a `replyPid`. An active run keeps its routine running: the scheduler skips it, and Run now and webhooks wait. It counts against the concurrency limit unless it is `waiting` or `retrying`.
- A `replyPid` whose process is gone becomes null the next time runs are listed, and a `reply_error` line says so.
- In the transcript, each message is followed by its reply's items, keyed under `reply-<n>`, after the run's after hook. A reply's session start is left out.
- A message logged without a source came from the dashboard, since only it sent messages before webhooks could.

#### Messages while a run works

`POST /api/runs/<routine>/<id>/messages` to an active run, with `{ "text": "…", "timing": "while_working" }` or `"after_run"`, answers 202 at once and queues the message in `<id>.messages/`, a file each, in `messages.ts`. A `command` run answers 409.

1. Claude takes it `while_working`, the default: it runs with `--input-format stream-json`, its prompt is the first line of its input, and the input stays open. Each second the runner writes the queued messages to it, and appends each to the event log as `{"type":"message","text":"…","source":"dashboard","timing":"while_working"}`. Claude reads it at its next step, such as after the tool call at work.
2. At the end of each turn, the runner writes what is queued, which starts another turn, or ends the input, and Claude exits. A turn that failed, such as at a usage limit, gets no more messages: they wait for the next process, the one that continues the session, or for the run to end.
3. Codex reads its prompt once, so its messages are `after_run`, like the ones sent with After this run ends. Once the run, its after hook or a reply ends, the runner continues the session with every message still queued, joined into one, as a reply, and again until none is left. It writes the record with its own pid as `replyPid` first, so the run stays active in between.

Invariants:

- Each turn of a process reports its own turns and time, which add up, and the cost and tokens of the whole process so far, which the last one gives.
- In the transcript, a message read while working comes after the items of the events before it, labelled Sent while it worked, and the agent's own events go on after it. The session start that a later turn repeats is left out. While the run is active, the queued messages follow the items, as `isQueued`.
- Retention deletes the queue of each run it deletes.

### scheduler

The daemon's decision of when routines start. Every `KOMBINAT_TICK_SECONDS` (default 30) it collects each scheduled routine's cron times that came due since the later of the last tick and the routine's last scheduled time, at most 7 days back, and keeps only the latest one.

- The run's trigger is `catch_up` when more than one time came due or the time is older than two ticks plus 60 s, and `schedule` otherwise.
- A disabled routine gets a skip. A routine that is already running queues the time, see [Several runs](#several-runs), unless another scheduled time of it already waits in the queue or it has a `check`, whose next time checks again: then the time gets a skip.
- At the concurrency limit (`KOMBINAT_MAX_CONCURRENT`, default 3) the routine does not start and no skip is recorded. The limit counts runs at work, not routines. A `waiting` or `retrying` run takes no part of the limit.
- A routine with `runs` above 1 starts a batch, see [Several runs](#several-runs).
- Last, each enabled routine whose `poll` is due is [polled](#polling), which takes no part of the limit.
- `scheduler.json` holds `lastTickAt` and, for each routine, its last scheduled time and its last 50 skips.

#### Several runs

A routine's `runs`, from 1, the default, to 20, is how many runs each start makes: a scheduled time, a one-time run, Run now and `POST /api/routines/<name>/run`, whose body can set `runs` and `maxParallel` for that start. `maxParallel`, from 1, the default, to `runs`, is how many of them work at once. Webhooks and `kombinat run` start one run each. In `queued-runs.ts`, one queue holds every run that waits: the runs of a start, the [webhooks](#webhook) and polled items that came while the routine ran, and a scheduled time that came while it ran:

1. The start begins the first run as before and writes the others to `<state dir>/queued-runs.json` as `{ "runs": [{ "routine", "id", "trigger", "scheduledFor", "maxParallel", "queuedAt", "startedAfter", "flowRun", "conversation" }] }`, oldest first, with the ids they will get. A prompt for the start goes into the `.prompt` file of each id. A webhook or polled item waits with `maxParallel` 1 and its body in the `.payload` file of its id. A scheduled time writes all the runs of its start, the first with `maxParallel` 1, so it waits until no run of the routine is at work.
2. The tick, after the waits it continues, starts each queued run while its routine has fewer active runs than its `maxParallel` and the concurrency limit has a slot. A run that cannot start holds back the later runs of its routine, so they start in order, and a webhook or polled item holds them back for the rest of the tick once it starts, so a message never works beside the run of its own conversation. A start from the API, a check or an approval does the same at once, so the runs it allows at once start together.
3. A queued run of a `claude` routine waits while a Claude run on the same account waits for a usage limit or that account's latest plan usage says a limit is used up, until its reset.
4. `POST /api/routines/<name>/queued-runs/cancel` drops the routine's queued runs and their prompts and payloads, and `POST /api/routines/<name>/queued-runs/<id>/cancel` drops one, or answers 404 once it has started, in `routine/queue.ts`.

Invariants:

- A routine with queued runs is running: Run now answers 409, and webhooks and replies wait.
- A queued run of a routine that is gone is dropped. A disabled routine keeps starting the runs of a start, as it does a Run now, and holds its webhooks and polled items until it is enabled.
- The routine detail lists them in `queue`, with the size and the first 2,000 characters of each payload, and the summary counts them in `queueLength`.

#### Checks

A routine's `check`, a shell command, decides whether a scheduled time starts a run, in `check.ts`, so a routine that often has nothing to do spends no tokens then.

1. The tick does not wait for it: the check runs in `cwd` with the before hook's `KOMBINAT_REPO`, `PATH` and 3-minute limit, plus `KOMBINAT_ROUTINE`, and the routine counts as starting and takes a slot until it ends. With no `cwd`, the run starts without it, and its preflight fails.
2. Exit 78 starts nothing: the scheduled time gets a `nothing_to_do` skip with the first 500 characters of the check's output in `checkOutput`.
3. Otherwise the check's line, `{"type":"check",…}`, goes first into the event log of a new run id, and the run starts with that id, or gets an `already_running` skip when the routine started meanwhile, such as with Run now. With `runs`, the run starts its batch. A check that failed to start, exited with another code or ran past its limit leaves its error in `<id>.check-error`, and the runner fails the run with it before the worktree, the before hook and the agent. The after hook still runs.

Run now, one-time runs, webhooks and `kombinat run` start the agent without the check.

#### Chains

A routine with `startsAfter: <routine>` starts after a run of that routine ends as its `startsWhen` asks: `succeeds`, the default, `fails` for every other end, `finishes` for any end, or `has-findings` for a run the inbox files under Has findings. In `chain.ts` and the tick:

1. The first tick that sees the setting writes `{ "routine", "endedAt" }` with the tick's time to the routine's `chainedAfter` in `scheduler.json`. Runs that ended before do not count.
2. Each tick looks at the runs of the routine before it that ended after `endedAt`. Like missed scheduled times, they start one run: after the newest one that meets the condition. `endedAt` moves to the newest end once the routine starts, or at once when none meets the condition or the routine is disabled.
3. Unlike a scheduled time, it waits while its routine runs and at the concurrency limit instead of being skipped. It starts with the trigger `chain` and without the check, and with `runs` it starts a batch. Each run of the start gets `startedAfter`, the run it starts after, and `flowRun`, the `flowRun` of that run, or that run itself when it has none.
4. Each run of the start gets, after the prompt and before its memory, which run it started after, how it ended and its result, or its error, in a code fence, through the `.prompt` file of its id.
5. A routine with `approval: true` does not start: the tick records an [approval](#approval) of the run instead, and `endedAt` moves as if it had started.

Invariants:

- Routines that start after each other in a loop never start this way. `validate` reports a loop and a `startsAfter` with no routine file.
- The routine detail lists the chain in `chain`: from its first routine, each before the routines that start after it, with their last runs and `approval`. It is empty when no routine starts after the routine or before it.

#### One-time runs

A routine can also run once at a time the user picks, such as tonight at 02:00, without a change to its file: `POST /api/routines/<name>/one-time-runs` with `{ "at": "<ISO time>" }`, and `POST /api/routines/<name>/one-time-runs/cancel` with the same body. `<state dir>/one-time-runs.json` keeps them as `{ "runs": [{ "routine": "…", "at": "…" }] }`, oldest first.

- The time must be in the future and at most a year away, a routine holds at most 20 of them, and the same time is kept once. A disabled routine answers 409, and cancelling a time it does not have 404.
- From its time, the tick starts it after the scheduled times, with the trigger `schedule`, or `catch_up` when it is late as a scheduled time would be, and `scheduledFor` set to the time. Unlike a scheduled time, it waits while its routine runs or at the concurrency limit instead of being skipped, since it was asked for once.
- Like missed scheduled times, the due one-time runs of a routine make one run: the tick keeps only the latest, drops the ones more than 7 days old, and drops the late ones of a routine whose missed scheduled time it starts in the same tick.
- A one-time run of a routine that is disabled by its time gets a `disabled` skip, without a change to the last scheduled time, and one of a deleted routine is dropped.
- The routine's next run is the earliest of its cron time and its one-time runs, the detail lists them in `oneTimeRuns`, and the calendar shows them as planned blocks.

### routine

A named, version-controlled unit of recurring agent work: one markdown file, `routines/<name>.md`. Its frontmatter holds scalar values only and sets `name`, `description`, an optional `group`, `schedule`, `cwd`, `agent` and its settings, among them the [`account`](#accounts), `enabled`, `webhook` with an optional `webhookGate`, an optional [`poll`](#polling) with its `pollMinutes`, `worktree`, `timeoutMinutes`, `retries`, `runs`, `maxParallel`, optional [`metrics`](#metrics), an optional [`check`](#checks), optional `before` and `after` hooks, and an optional [`startsAfter`](#chains) with its `startsWhen` and [`approval`](#approval). The body is the prompt. `routines/defaults.yaml`, in the same `key: value` lines, can set an `after` for every routine of the folder: a routine without its own gets it when it loads, and `after: false` gives it none.

- `name` equals the file name and is lowercase kebab-case.
- `group` is lowercase kebab-case too and cannot be `all` or `none`, the dashboard's names for every routine and for the routines without a group. The Routines page shows the routines of a group alone, at `/?group=<group>`, and the routines without one at `/?group=none`.
- `schedule` is a 5-field cron in local time, or `manual`, which is stored as `null`.
- `cwd` is required, and a leading `~` is expanded.
- The prompt is not empty.
- `agent` defaults to `claude`, `enabled` to `true`, `webhook` and `worktree` to `false`, `timeoutMinutes` to 55 and `retries` to 0. `webhook` and `worktree` must be `true` or `false`, `webhookGate` needs `webhook: true` and `check` needs a schedule. `pollMinutes` needs `poll`, is a whole number from 1 and defaults to 5. `runs` and `maxParallel` default to 1, and `maxParallel` is at most `runs`. `startsAfter` is a routine name, `startsWhen` needs it and defaults to `succeeds`, and `approval` needs it, is `true` or `false` and defaults to `false`.
- The schedule gives the routine its next run, `null` when it is manual or disabled, and its label: `Manual` or the cron in words.

Clients see a routine as a summary (its definition plus next run, running, last run, last skip and [tokens](#tokens) of the last 7 days) or a detail (plus the prompt, skips, the queue, webhook calls, [one-time runs](#one-time-runs) and [memory](#memory) notes). Its runs come page by page from `/api/runs`. They can start it with Run now, which answers 409 while the routine is running, and can give that run a changed prompt, which only that run gets. The dashboard's New run on the Runs page starts such a run with a prompt written from scratch, in the routine the user picks.

A routine with `webhook: true` also starts from a [webhook](#webhook). A routine with `poll` also starts from each new item its command [lists](#polling).

#### Memory

Notes that a routine keeps for its next runs, in `memory.ts`. `memory` defaults to `true` for `claude` and `codex` and to `false` for `command`, which cannot have it.

1. The runner reads `<state dir>/memory/<routine>.md` as the run starts and adds it to the end of the prompt, after a webhook's payload, with how to update it. The resumed session keeps them, so a reply adds them after its message only when a dashboard, a hand edit or another run changed them since the session last got them, and the run keeps that time in `memorySentAt` once the reply succeeds. Otherwise the reply adds one line on how to update them.
2. The agent ends its last message with the new notes between a `<routine-memory>` and a `</routine-memory>` line, or leaves them out when they stay the same. The last whole block of the result counts, without a code fence around the notes, and an empty block changes nothing.
3. The runner saves the notes and takes the block out of the result before it writes the record, so the after hook, the inbox and the dashboards see the result without it. The transcript leaves the block out of the agent's texts and results too.

`PUT /api/routines/<name>/memory` with `{ "text": "…" }` saves the notes from a dashboard, and an empty text clears them. A routine without memory answers 409.

Invariants:

- The notes are at most 20,000 characters. Longer notes from an agent lose their last lines, and longer ones from a dashboard answer 400.
- Notes that changed while the run worked, from a dashboard or by hand, win: the run's notes are not saved.
- Each change writes `<routine>.json` next to the notes with when it came, from a run, with its id, or from the user, and the lines it added and removed. A notes file newer than that by more than 2 s was changed by hand and counts as changed by the user, without counts. Clearing deletes the notes file.
- The routine detail serves the notes, their file and the last change in `memoryNotes`, `null` without memory. The summary's `memory` says whether the routine has it.

#### Flow runs

The chains of the routines are flows, in `flows.ts`. A flow starts at a routine that starts after no routine, or after one without a file, and lists the routines after it step by step. A routine that no routine starts after is no flow. Routines in a loop belong to none. Its stages are its steps, with an approval stage before each step but the first that has a routine with `approval: true`.

A flow run is one pass through a flow, in `flow-runs.ts`: a run of one of its routines that no chain started, its first run, the runs that started after it, step by step, and their [approvals](#approval). Its id is its first run, `{ "routine", "id" }`.

1. A run joins the flow run of the run in its `startedAfter`. Every run of a batch has the same `startedAfter`, so they all join. An approval joins when it reviews one of its runs or the run its id names, which may be deleted, or when the run it started is one of its runs.
2. A chain run without `startedAfter`, written before the field, joins by the old rules: after a routine with `approval`, the run that the approval of the run before names in `startedRunId`, and otherwise the first chain run of the next routine that started after the run before ended and before the next run of that routine ended. A chain run with `startedAfter` never joins by time.
3. Its state, in `flow-run-state.ts`, is `needs_you` while one of its runs failed, timed out, was aborted or has blocked actions and no decided approval reviewed it, or while one of its approvals waits, `working` while a run works or an approved one starts, `declined` after a decline and `done` otherwise. With the state it shows one approval and one run: the waiting, starting or declined approval with the run it reviews, or else the run that needs the user, works or got furthest. Its stage is that of the approval, or of the run.
4. `listAllFlowRuns` lists every flow run. `listFlowRuns`, the list of the flow's Flow runs card, leaves out a flow run whose first run is of a later routine when that run ended `done` alone, so it shows the passes through its first routine and those of later routines that went on or need the user. A run's page looks its flow run up in the full list.

`flowRun` on each record names its flow run without the others, for the after hook's `KOMBINAT_FLOW_RUN`, and keeps a run in its flow run when the run before it is deleted: such a run stays with the first run its `flowRun` names, and when that one is deleted too, the oldest run left stands in as the start, under the same id. `flows.ts` finds a flow by its first routine or by any of its routines, `flow-runs.ts` finds a flow run by its id and puts those that wait for a decision first, `run-key.ts` finds the flow run of a run from its `flowRun`, or the run itself when it is a first run, and `flow-run-stages.ts` lists the stages of a flow run: the runs of each routine in it, an empty list for a routine without one, and the approvals of this flow run at an approval stage. The dashboard lists the flows and gives each flow a page with its trigger and steps, a link to each flow run that waits for a decision and its recent flow runs, and each flow run a page of its stages, where its approvals are decided.

### approval

A person's look at the result of a run before the next routine of its chain starts with it, `GET /api/approvals`. A routine with [`startsAfter`](#chains) and `approval: true` does not start by itself: each tick that would start it records an approval in `<state dir>/approvals.json` as `{ "approvals": [...] }`. An approval belongs to the routine that waits, its `nextRoutine`, and names the run under review, its `reviewedRun`, by routine and id. The dashboard decides it on the page of its flow run, which the Inbox and the page of the flow link to, with `POST /api/approvals/<id>/decision` and `{ "decision": "…", "note": "…" }`, in `decision.ts`:

1. `approve`, with an optional note, writes `approved`, the note, the time and the result under review, and starts the routine at once when it can. It answers 409 while the run under review works, when it was deleted and when the routine is disabled.
2. `ask_changes` needs a note, or answers 400. The note goes into `feedback` and, with what to do, as a message to the run under review, which continues its session in a reply. It answers 409 when the run was deleted, while it or its routine works, and when it has no session. The approval stays waiting.
3. `decline`, with an optional note, writes `declined`, the note, the time and the result. Nothing starts.

A decision answers 202, 400 without one of the three decisions, 404 for an unknown id and 409 for an approval that does not wait.

An approved approval starts its routine from the tick, or at once after the decision, like a chained start: with the trigger `chain`, without the check and with `runs` as a batch, and it waits while its routine runs, at the concurrency limit and while the routine is disabled. Each run of the start gets, after the prompt, the run under review, the result that was approved and the note, in code fences, through the `.prompt` file of its id. `startedRunId` then names the first run. Like a chained start, its runs get `startedAfter` and `flowRun` from the run under review, or from its key when its record is gone.

Invariants:

- Only a waiting approval takes a decision.
- A routine gets one approval per run under review: a tick that finds the same run again records none.
- The result under review is the newest answer of the run: the result of its last reply that answered, or that reply's last message when the agent's result carries no text, as with Codex, or else the run's result or its error. `GET /api/approvals` serves each approval with its run, and a waiting one with that answer as its `result` and the error of its last reply as `replyError`: the reply failed, or its agent answered with an error. `replyError` is `null` when there is no reply, once a later reply answers, and for an approval that is decided. Both come from one read of the transcript, in `answer.ts`.
- A waiting approval whose run under review is replying is revising. Otherwise a waiting one is waiting, an approved one is starting until it has `startedRunId`, then approved, and a declined one is declined.
- The retention never deletes the run of a waiting approval. A waiting approval is dropped when its routine is gone, has no `approval` or starts after another routine, and when its run is deleted. An approved one that has not started stays while its routine exists. Of the others, the newest 100 stay, `MAX_DECIDED_APPROVALS`.
- An approval belongs to the [flow run](#flow-runs) of the run under review, at the approval stage before its routine. The flow run waits there while the approval waits, is working while an approved one starts and declined after a decline. A run whose approval is decided no longer makes its flow run need the user.

### template

A ready routine of New routine. `template/templates.ts` holds them in five categories, Code, Product, Watch, Reports and Home, each with its settings, prompt and what it needs, such as a git repository, the GitHub CLI or macOS. A template of the `command` agent has a `command` and no model, effort or permission mode. The dashboard lists them on New routine, where the user can pick the agent and its model and change the prompt before adding. `POST /api/routines` with `{ "template", "name", "cwd", "schedule", "agent", "model", "prompt" }` writes `routines/<name>.md` from the template, in `templates.ts` of routine's daemon half, and answers 201 with the name and the file relative to the project folder.

- The name is lowercase kebab-case, the schedule a cron or `manual`, `cwd` a folder that exists, and the prompt not blank. It answers 400 otherwise and 404 for an unknown template.
- It never replaces a file: a name that is taken answers 409.
- The agent and model come from the [agents of this machine](#agent). A null `model` leaves the choice to the agent.
- A routine of another agent than the template's gets no `effort` and no `permissionMode`, which mean something else to each agent. A template that runs a command keeps its agent, and the request answers 400 otherwise.
- The file gets the template's title as its description and the prompt of the request as its body, and a manual schedule drops the template's `check`, which runs only at scheduled times.

### webhook

A request from another app that starts a routine, `POST /api/routines/<name>/webhook`. The daemon half receives it in `receive.ts`, with the gate in `gate.ts`, and `cli/src/api/webhook.ts` logs the call and turns the outcome into an HTTP answer.

A routine with `webhook: true` accepts it. Its request body, at most 256 KB, becomes the run's payload, and the answer is 200 with the run's id. Without the flag it answers 404, and 409 when the routine is disabled. Each such run has the trigger `webhook`.

While the routine runs or has runs waiting, an accepted request joins the routine's [queue](#several-runs) instead and still answers 200 with the id its run will get. A routine holds at most 100 queued webhooks and polled items, after which the answer is 429. The scheduler starts them, so they wait while it is off.

The routine's `webhookGate`, a shell command, decides about each request first. It runs in the project folder with the `before` hook's `KOMBINAT_REPO` and `PATH`, gets the raw body on stdin and the headers as JSON in `KOMBINAT_WEBHOOK_HEADERS`, and is killed after 3 s, which answers 504. Exit 0 starts the run, and a non-blank output replaces the payload. Exit 79 makes the request part of a conversation, see below. Exit 78 starts nothing and answers 200, with the output as the body when it is JSON and `{"ok":true,"runId":null}` otherwise, so senders such as Linear do not retry. Any other exit answers 401 and logs the gate's stderr in the daemon log. The gate runs before the disabled check and the queue, so an ignored event never gets a 409 or waits.

#### Conversations

A gate that exits with 79 prints `{"conversation":"<key>","message":"…"}`, with a key and a message that are not blank, or the request is rejected with 401. The key ties the requests of one conversation in the other app to one run of the routine, in `start.ts`:

1. The conversation's run is the newest run of the routine with that key in `conversation`, when it has a resume command.
2. With such a run, the message continues it as a dashboard message does, with `"source":"webhook"`. Without one, the message is the payload of a new webhook run that gets the key.
3. While the routine runs or has runs waiting, the request is queued like any other, with the key in its `conversation`, and 1 and 2 happen when the scheduler takes it. The answer's `runId` is the newest run with the key when it is active or has a resume command, else the run that is starting with the key, else the run that an earlier queued request with the key will start, else the request's own. A run at work counts before it reports its session, so the answer can miss when that run ends without one.

#### Polling

A routine's `poll`, a shell command, lists the items of an app that cannot reach the machine, in `poll.ts`. The tick starts it every `pollMinutes`, at most half a tick early, for each enabled routine that has one, and does not wait for it. It runs in the project folder with the before hook's `KOMBINAT_REPO`, `PATH` and 3-minute limit, plus `KOMBINAT_ROUTINE`. A routine has one poll at a time.

1. It prints one JSON object per line, an item: `{"id":"…","body":…,"conversation":"…"}`. The `id`, a string or a number, tells items apart, and one printed twice counts once. The `body` becomes the payload, as it is when it is text and as JSON otherwise, and the whole line when there is none. The optional `conversation` is the key of a [conversation](#conversations).
2. `<state dir>/polls/<routine>.json` holds when the routine was last polled and the ids it has seen. The first poll that succeeds only notes the ids. After it, each item with a new id starts, continues or queues a run as an accepted request does, without the gate and whether or not the routine has `webhook: true`, and is [logged](#call-log) as a call with the source `poll`. Its run has the trigger `poll`, also while it waits in the queue, and a message it adds to a conversation's run has `"source":"poll"`.
3. An item that finds the queue full or the routine disabled stays new, and so do the items after it, so a later poll takes them.
4. The id of every item the command still prints is kept. Of the items it no longer prints, the newest 1,000 ids are kept. The ids are written after the runs start, so a daemon that stops in between starts those items again on the next poll.
5. A poll that fails to start, exits with another code than 0, runs past its limit or prints a line that is not a JSON object with an `id` starts nothing and leaves the ids as they are. When the routine is idle, the poll's line, `{"type":"poll",…}`, goes first into the event log of a new run with the trigger `poll`, which fails with the error before its agent starts, as after a failed [check](#checks). Of several failures in a row only the first does so, until a poll succeeds.

#### Call log

Each request that reaches a routine with `webhook: true`, and each new item of a poll, is logged as a call in `<state dir>/webhooks/<routine>/<id>.json`, in `call-log.ts`: when it came, its outcome (`started`, `continued`, `queued`, `ignored`, `rejected`, `timed_out`, `disabled` or `queue_full`), the status of the answer, its source (`request` or `poll`, and `request` for a call logged before there were polls), the run it started, continued or will start and the gate's reason for a rejection. Its whole body sits next to it in `<id>.body`. The id is the time it came in milliseconds, strictly increasing, so the file names sort oldest first.

- A routine keeps its newest 100 calls: logging a call deletes the older ones.
- The routine detail serves them newest first, each with the size of its body and its first 500 characters instead of the body. It reads only the start of each body file, since clients poll the detail.
- With a run retention set, the daemon deletes the calls that came longer ago than that, at the same times as it deletes runs. Unlike with runs, the newest call of a routine is not kept.

### settings

How the daemon itself behaves, set from the dashboards, `GET` and `PUT /api/settings`, and kept in `<state dir>/settings.json`. `runRetentionDays` is how long runs and [webhook calls](#call-log) are kept, `null` for forever, which is the default. The dashboards offer 1 week, 1 month, 3 months and forever.

### release

A published version of Kombinat, `GET /api/releases`: the installed version, the releases newer than it, newest first, with their notes from GitHub, the skipped version and the command that updates the project, such as `pnpm add --save-exact kombinat@0.6.0`.

Only a package installed from npm looks for releases, at most once an hour, and a failed check keeps the list of the last one. A checkout updates with `git pull`, so it reports none. Drafts, prereleases and tags that are not `x.y.z` are left out.

The website's changelog reads the newest 100 releases from the GitHub API, newest first, with the screenshots of their notes as images and `#88` as a link to the pull request.

`POST /api/releases/<version>/skip` stores the version in `<state dir>/releases.json`. The newest release is offered until it is skipped, and a newer one is offered again.

### inbox

The runs that ended since the user last looked, `GET /api/inbox`, so that a failure or a finding is not missed among the quiet runs. `<state dir>/inbox.json` holds `since`, written the first time a client asks for the inbox or marks a run read, and the runs read since then.

- A run is unread when it is not active, ended after `since` and is not among the read runs. A run without an end time counts from its start.
- `POST /api/inbox/read` with `{ "runs": [{ "routine": "…", "id": "…" }] }` marks those runs read. It keeps only the keys of runs that still exist and ended after `since`, so the file shrinks as runs are deleted, and writes it only when it changes.
- The dashboard marks a run read when its page shows it finished, the TUI when it opens it, and Mark as read in the Inbox sends the runs on screen, so a run that ends meanwhile stays unread.
- Unread runs are grouped: Needs a look for every status but succeeded, Nothing to report for a succeeded run whose result is empty or starts with the word "No" or "Nothing", and Has findings for the rest.

#### Notifications

Each routine can notify of the runs that come into the inbox: `failures_and_findings` of Needs a look and Has findings, `failures` of Needs a look, `every_run` or `never`, the default. `<state dir>/notifications.json` keeps them as `{ "routines": { "<name>": "<level>" } }`, without the routines that never notify. `GET /api/inbox` serves the levels of the routines that still exist in `notify` next to the runs, and `PUT /api/inbox/notify/<name>` with `{ "level": "…" }` changes one.

- The dashboard shows them with the browser's notifications, so nothing leaves the machine and they come only while a tab or the installed app is open. It polls the inbox in the background while a routine notifies and the browser allows it.
- A run notifies once it comes into the inbox while the dashboard is open, so the runs that were unread when it opened stay quiet. A run whose page is on screen does not notify.
- A notification names the routine and its group, with the summary line, and opens the run. More than 3 runs at once, such as after the computer slept, make one that counts them by group and opens the Inbox.

### calendar

The read model of the Calendar's week and day views, `GET /api/calendar?from&to` for a range of at most 32 days.

- Run blocks are the runs that overlap the range. A block is at least 10 minutes long, and a running run extends to now.
- Planned blocks are the future cron times and [one-time runs](#one-time-runs) of enabled routines, from the later of `from` and now.
- A planned block is as long as the median of the routine's 5 newest finished, non-aborted runs, rounded up, at most the timeout and at least 10 minutes, and marked estimated. Without such runs it is 20 minutes, or the timeout when that is shorter.
- Blocks of different routines that overlap list each other's ids.

#### Plan forecast

`GET /api/calendar/forecast` forecasts the weekly limit of each account that a Claude routine runs on, until its reset, in `forecast.ts`. An account without a weekly limit, or whose limit has reset since its last report, has none.

- A dollar of runs costs the share of the limit that this week's runs used per dollar: `usedRatio` divided by the `costUsd` of the account's Claude runs that started since the week began, 7 days before the reset, until the plan usage was reported. Claude reports the share in whole percents, too coarse to measure one run, so the forecast measures the week. The user's own Claude sessions use the same limit and raise the share a dollar costs.
- `estimate` is `null` until `usedRatio` reaches 5% and those runs cost something.
- The planned runs are the cron times and one-time runs of the account's enabled Claude routines from now until the reset. Each costs the median `costUsd` of the routine's 5 newest finished, non-aborted runs that reported one. A routine without such runs is left out and counted in `unestimatedRuns`.
- In time order, the run that brings the total to 100% and every run after it wait for the reset, as the scheduler holds runs while a limit is used up. `runsOutAt` is the start of the first, `waitingRuns` the first 20 with `waitingRunCount` counting them all, and `routines` each routine's share and planned runs, the largest share first.

### insights

The Insights page's read model, `GET /api/insights?days`, for a period of 7 days, the default, or 30. It answers 400 for any other.

- The period is today and the days before it, in the daemon's time zone, and its runs are those of the routines that exist that started in it. `previous` sums the same number of days before it, up to the time of day it is now, so today so far compares with the same hours. `previous` is `null` when `retentionDays`, the run retention it also returns, is shorter than twice the period: the retention has deleted those runs, and the page says so in place of a change.
- A run is finished once it succeeded, failed, timed out or was aborted, and failed in the last three cases. A run at work or waiting counts in `runs` only.
- `averageRunMs` is the average time from start to end of the finished runs, aborted runs left out, `null` without any. An aborted run ends when the daemon notices its runner is gone, which can be hours after it stopped, such as after the Mac slept.
- `tokens` add up the [tokens](#tokens) of every run that reported them. `daily` holds the runs, failed runs and tokens of each day of the period, oldest first.
- `routines` holds each routine that ran in the period with the same totals and its share of the tokens, most tokens first, then most runs. A routine whose runs reported no tokens, such as a command, has `null` tokens and comes after those that did.
- `metrics` holds, for each routine by name and each of the [metrics](#metrics) its runs of the period reported, the sum, how many runs reported it, the sum of each day of the period and the sum of the period before, `null` when the retention has deleted those runs.

### daemon

The running kombinat service as its clients see it through `GET /api/status`: version, pid, start time, last scheduler tick, routines and state folders, agent binaries, concurrency limit, running count, time zone and now.

`running` counts the runs at work, so a run that waits for a usage limit or a retry is left out. It can pass `maxConcurrentRuns`, since Run now, New run and a message to a run start at once, and the dashboard and the TUI then show the count alone.

`claudeUsage` is how much of the Claude subscription the newest run used, or `null` before any run reported it:

- Claude Code's stream-json reports it in each `rate_limit_event` as the share used and the reset time of the 5-hour and the weekly limit. The runner writes the latest one to `<state dir>/plan-usage/claude.json` with the time it came, which the status serves.
- A limit whose reset time has passed is left out, because what was used since is unknown until the next run reports it. The dashboard and the TUI show the share left of the most used limit next to the running count.

`accounts` lists the [accounts](#accounts) that `claude` and `codex` routines run on, the primary one first as `null` and the rest by name, each with its count of routines and its `claudeUsage`, `null` without a `claude` routine. With more than one, the dashboard's header names each with its share left, at most the two with the least left, and the TUI's status panel has a line for each. The Routines table and the routine's page name the account of each routine only then, since one login needs no label.

`GET /api/events` is a stream of server-sent events with one `data: change` event, at most every 300 ms, after a routine file, a run record, a webhook call, the memory of a routine, `inbox.json`, `approvals.json`, `notifications.json`, `one-time-runs.json`, `queued-runs.json` or the skips and last scheduled times in `scheduler.json` change. Run logs and the tick time do not count: logs grow with every agent event, and clients poll the tick time with the status. A client refetches what it shows on each event and once after it reconnects. It reconnects 5 s after the stream breaks and stops when the answer is an error, such as from an older daemon or the website's demo. The dashboard follows the stream only while its tab is visible, since browsers allow 6 connections to a host across all tabs, and refetches when the tab shows again.

Its health is `unreachable` when the request fails, `stale` when there has been no tick or the last tick is more than 5 minutes old, and `healthy` otherwise.

## Dependency orders

A domain imports only the domains on the levels before its own, never one on its own level. There is one order of levels per half. The map at the top of the [Architecture section of AGENTS.md](../../AGENTS.md#architecture) writes them out, and [architecture.js](../../architecture.js) keeps them for the checks. Why each is what it is:

- Shared: agent sits below every other domain and imports none, since a transcript and a run record name its usage limits and the status and the calendar read its plan usage. A run record holds its agent's name, a run's transcript request returns a transcript, a routine summary embeds its last run and last skip and a detail its queue and webhook calls, calendar entries carry run statuses and triggers, the inbox lists runs and insights sum them. A template describes a routine, and the dashboard's form that adds one from a template is built from routine's pieces, such as its prompt editor, so template sits above routine. Routine names a template only by its id, in the request that adds a routine. An approval names the run under review and serves it, and the flows of routine show approvals, so approval sits between run and routine.
- Daemon: a routine validates its agent's settings, a run's retention comes from the settings, a run starts a routine's agent, a webhook starts or queues a run, an approval continues the run under review in a reply, and the scheduler loads routines, records approvals and starts runs, approved runs and queued runs.

The orders differ, because routine is below run in the daemon but above it in the shared half. Each half is acyclic on its own, and any daemon domain may import any shared domain. The domain folders of `web-app`, `tui` and `website` follow the shared order. ESLint flags an import that breaks an order as you write it, and `architecture.test.js`, part of `pnpm test`, checks every import by the file it reaches, tests and `await import()` included: the agent adapter tests build their task with `makeAgentTask` instead of importing routine code, and the tests that load modules with `await import()` after they set the environment keep to the order too.

Besides its levels, a shared domain may import the `ids.ts` of any other, see [Ids](#ids).

## Ids

An id is a branded string: `RoutineName` is a routine's name, which is its id, `RunId` a run's id, `CalendarEntryId` a calendar entry's id, `WebhookCallId` a webhook call's id, `ApprovalId` an approval's id, `SessionId` an agent's session, `RoutineTemplateId` a template's id and `ReleaseVersion` a release's version. A plain `string` does not pass for an id, and one id does not pass for another. A string becomes an id only through its schema's `parse`, where it comes in: a routine file, a state folder, a URL, a CLI argument, an agent's output or a test. The brand exists only in types, so the JSON stays the same.

Each id lives with its schema in the `ids.ts` of the domain it names: `routine/ids`, `run/ids`, `calendar/ids`, `webhook/ids`, `approval/ids`, `agent/ids`, `template/ids` and `release/ids`. Ids cross the levels: a run record holds its routine's name, a webhook call its run's id and the request that adds a routine its template's id, while routine sits above run, run above webhook and template above routine. So `ids.ts` imports only zod, which keeps it a leaf that any domain can import without a cycle. In `routine/schemas.ts`, the routine name would make one: that file imports the run schemas, which need the routine name as they load.

## Files

A domain folder in this package can have:

- `types.ts`: the types inferred from the schemas and other domain types;
- `schemas.ts`: zod schemas of what kombinat stores or serves. The JSON on disk and over HTTP is a contract;
- `ids.ts`: the ids of the domain with their schemas, importing only zod, see [Ids](#ids);
- `routes.ts`: the routes of the domain's API paths, one const object with a key per request: the method, the path with its `:params`, the zod schema of the JSON body, `null` without one, and of the answer. A stream, such as `GET /api/events`, has a method and a path only, in a table of its own;
- `requests.ts`: API requests. Each takes an `Api` from `utils/api` first: the `api` of `web-app/src/api.ts` in the browser, the TUI's client with its base URL and timeout. It takes its path, method and answer schema from its route;
- the decision of a request, in the file of its concept: a pure `decide…` function that takes the body and the facts, such as whether the routine is running, and returns an `ApiError` of `utils/response` or what to do. The daemon and the demo call the same one, so the checks, their order, the status and the text exist once. A request that has a single check, such as the query of `GET /api/runs`, parses it with a shared function and answers its shared `ApiError`. What needs files or processes stays in the daemon, after the decision: the routine file and its folder when a routine is added, the changes of a worktree and whether the runner of a waiting run is alive. The demo leaves out receiving a webhook and skipping a release, whose checks only the daemon has;
- `constants.ts`: fixed values, such as `RUNS_PAGE_SIZE` and `STALE_TICK_MS`;
- `utils.ts`: the pure rules and labels that have no file of their concept yet: all of them in a small domain, and the rest in a domain whose concepts have files, such as `routine/utils.ts` next to `routine/chain.ts` and `routine/name.ts`. `run` and `inbox` keep every rule in a file of its concept, such as `run/status.ts` and `run/worktree.ts`, and have no `utils.ts`;
- `mocks.ts`: test data, imported only from `*.test.ts`, `*.e2e.ts` and `packages/e2e`;
- `*.test.ts`: unit tests next to the rules they cover, run by `pnpm test`.

`template/templates.ts` holds the ready routines of New routine, which are data too large for `constants.ts`.

Other packages import them per file, such as `domains/run/schemas`. Inside this package, files import each other by relative path.

## Rules

- No request handling, no `node:*` outside `*.test.ts`, no env and no cli config: the daemon, the TUI and the web app all run this code.
- No React, React Query, lucide-react or `design-system`, because cli and tui import this code. A component that knows a domain lives in the `components/` of `packages/web-app/src/domains/<domain>`, and its hooks in `queries.ts` there.
- Every pure rule and label of a domain lives here, whoever uses it, in `utils.ts` or the file of its concept. The daemon halves hold what needs node, files, processes or config. Each renderer keeps its own icons and colours.
