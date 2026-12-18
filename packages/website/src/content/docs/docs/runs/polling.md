---
title: Polling
description: Start a Kombinat run for each new item that a command lists, such as a new pull request, when an app cannot reach your machine with a webhook.
---

Polling starts a run for each new item that a command lists, such as a new pull request to review. Use it when an app can't reach your machine with a [webhook](/docs/runs/webhooks), such as behind a firewall without a tunnel.

## Set up a poll

Add `poll`, a shell command that lists the app's items, and how often to run it:

```yaml
poll: gh pr list --search review-requested:@me --json number,title,url --jq '.[] | {id: .url, body: .}'
pollMinutes: 2
```

| Setting       | Default | What it does                                            |
| ------------- | ------- | ------------------------------------------------------- |
| `poll`        | none    | The command that lists the items                        |
| `pollMinutes` | `5`     | How often the command runs, in whole minutes, 1 or more |

`pollMinutes` needs `poll`. The routine needs no `webhook: true`. Without it, no request from outside starts the routine.

## What the command prints

The command prints one JSON object per line, one for each item there is to work on:

```json
{ "id": "https://github.com/acme/app/pull/42", "body": { "number": 42, "title": "Fix the login" } }
```

| Field          | Required | What it is                                                                                |
| -------------- | -------- | ----------------------------------------------------------------------------------------- |
| `id`           | yes      | Tells the items apart, as text or a number. Each new id starts a run                      |
| `body`         | no       | What goes into the prompt, as text or any JSON. Without it, the agent gets the whole line |
| `conversation` | no       | Items with the same `conversation` go to one run, see [Conversations](#conversations)     |

Print the whole current list each time, such as every open pull request, not only the new ones. Kombinat remembers the ids it has seen and starts a run only for a new one.

## How the command runs

- It runs every `pollMinutes` in your routines folder, with `/bin/sh -c`.
- It gets `KOMBINAT_REPO`, `PATH` and `KOMBINAT_ROUTINE`, as a [check](/docs/hooks#check) does.
- It has 3 minutes.

`webhookGate` does not run for polled items, since no request comes in. Do its work in the command. Print only the items that should start a run, with the `body` and the `conversation` you want.

## How items start runs

- The first poll only notes the items that are there. Runs start for the items that appear after it.
- A run that an item starts has the trigger `poll`. The item is added to the end of its prompt.
- New items wait in the [queue](/docs/runs#the-queue) with the webhook requests and start one by one, oldest first.
- The [call log](/docs/runs/webhooks#call-log) keeps them as "Polled", where a request has the status of its answer.
- When the queue is full, the items that do not fit stay new, and a later poll takes them.
- A disabled routine is not polled. The items that appear meanwhile start runs once it is enabled.

## Conversations

Items with the same `conversation` go to one run, as the requests of a [webhook conversation](/docs/runs/webhooks#conversations) do. The first starts the run, and each later one is sent to it as a follow-up message. A follow-up reaches the agent as a new item from its poll.

For example, with the pull request as the `conversation`, every new comment on it continues the same run.

## Seen items

- Kombinat remembers the id of every item the command still prints.
- Of the items it no longer prints, such as closed pull requests, it remembers the newest 1,000. So an item that disappears and comes back starts no second run, unless more than 1,000 others disappeared after it.
- The ids are saved after the runs start. If the daemon stops in between, the next poll starts those items again. So an item can start a run twice, but is never lost.

The ids are kept on this machine in `~/.kombinat/polls/<routine>.json`. Delete the file to start over. The next poll notes the items again.

## When the command fails

A poll starts nothing when the command:

- exits with another code than 0
- takes more than 3 minutes
- prints a line that is not a JSON object with an `id`

Instead, a run fails before its agent starts. Its transcript holds the command's output as Poll. So a broken poll shows as a failed run and reaches the [`after` hook](/docs/hooks#after). Of several failures in a row, only the first fails a run.

:::caution
What the command prints goes into the prompt. Have it print only what the agent needs, from senders you trust. See [Security](/docs/security).
:::
