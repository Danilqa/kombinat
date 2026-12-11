# Webhooks

With `webhook: true`, a POST request also starts the routine, and its body is added to the end of the prompt:

```bash
curl -X POST http://localhost:7433/api/routines/review-pr/webhook -d '{"pullRequest": 42}'
```

| Status | When                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------- |
| `200`  | The run started or is queued: `{"ok":true,"runId":"…"}`, or the gate ignored the request: `"runId":null` |
| `401`  | The gate rejected the request                                                                            |
| `404`  | The routine has no `webhook: true`                                                                       |
| `409`  | The routine is disabled                                                                                  |
| `413`  | The body is over 256 KB                                                                                  |
| `429`  | 100 requests and polled items already wait in the queue                                                  |
| `504`  | The gate took longer than 3 seconds                                                                      |

While the routine runs, new requests wait in its queue, with its scheduled times and polled items, and start one by one, oldest first, at the daemon's 30-second check. They also wait while the Claude plan of the routine's account is at its usage limit. The Queue tab of the routine lists them, where you can remove one or all. The agent gets only the body, not the headers or the query string.

## Call log

The Webhooks tab of the routine, in the dashboard and in the terminal dashboard, lists its latest calls and [polled](#polling) items, newest first: when each came, the status of the answer or "Polled" for a polled item, what it did, such as the run it started or why the gate rejected it, and the start of its body. The daemon keeps the last 100 calls of each routine, with their whole body, in `webhooks/<routine>/` of its state folder, and deletes the older ones with the runs when the settings menu of the Runs page keeps runs for a limited time. Requests to a routine without `webhook: true` and bodies over 256 KB are not logged.

## Gate

`webhookGate` is an optional shell command that decides about each request first, for example to check the sender's signature or to skip events. It runs in the folder with `routines/`, gets the body on stdin and the headers as JSON in `KOMBINAT_WEBHOOK_HEADERS`, and has 3 seconds.

| Exit code | Result                                                                  |
| --------- | ----------------------------------------------------------------------- |
| `0`       | The run starts. What the command prints, if anything, replaces the body |
| `78`      | No run. The answer is `200`, with what the command prints if it is JSON |
| `79`      | The request belongs to a conversation, see [below](#conversations)      |
| Other     | No run. The answer is `401`                                             |

For example, to run only for new Linear issues:

```yaml
webhook: true
webhookGate: node scripts/check-linear.ts
```

```ts
// scripts/check-linear.ts
import { createHmac, timingSafeEqual } from 'node:crypto';
import { buffer } from 'node:stream/consumers';

const body = await buffer(process.stdin);
const headers = JSON.parse(process.env.KOMBINAT_WEBHOOK_HEADERS ?? '{}');
const secret = process.env.KOMBINAT_LINEAR_SECRET ?? '';
const signature = createHmac('sha256', secret).update(body).digest();
const expected = Buffer.from(headers['linear-signature'] ?? '', 'hex');
if (!timingSafeEqual(signature, expected)) process.exit(1);
const event = JSON.parse(body.toString());
if (Math.abs(Date.now() - event.webhookTimestamp) > 60_000) process.exit(1);
if (event.type !== 'Issue' || event.action !== 'create') process.exit(78);
const { identifier, title, priority, labels, description } = event.data;
const issue = {
  identifier,
  title,
  url: event.url,
  priority,
  labels: labels?.map(label => label.name),
  description,
};
console.log(JSON.stringify(issue));
```

It rejects requests with a wrong signature or older than a minute, skips everything but new issues, and prints only the fields the agent needs. The prompt stays short, and the queue shows which issue each request is about.

Keep secrets in `KOMBINAT_` variables: they are the only ones that `install` saves for the daemon.

## Conversations

Some requests belong together, such as the messages of one Linear agent session or the comments on one pull request. A gate ties them to one run: it exits with `79` and prints a key for the conversation and the message for the agent as JSON:

```json
{ "conversation": "<key>", "message": "…" }
```

- The first message of a conversation starts a run, as a request body would, and the run keeps the key.
- A later message with the same key continues that run, as a message sent from its run page does: it goes into the run's chat, and the agent resumes its session, told that the message came from a webhook. The hooks do not run again.
- When that run has no session to continue, such as a run of the `command` agent or one that failed before its agent started, the message starts a new run, which takes over the key.
- While the routine runs, messages wait in the queue with the other webhooks and continue their run once the routine is free.
- `runId` in the answer is the run that the message continues or starts. A queued message gets the run it is expected to continue, which can miss when a run still at work ends without a session.

Keys belong to one routine, and the key is kept on its run, so once the run is deleted, the next message starts a new one. Output that is not such JSON answers `401`.

For example, to keep one run per Linear agent session, check the signature as above, then:

```ts
// scripts/check-linear-agent.ts
const event = JSON.parse(body.toString());
if (event.type !== 'AgentSessionEvent') process.exit(78);
const message = event.action === 'created' ? event.promptContext : event.agentActivity?.body;
if (!message) process.exit(78);
console.log(JSON.stringify({ conversation: event.agentSession.id, message }));
process.exit(79);
```

The session's first event starts a run with the issue's context, and each message written to the agent in that session continues it.

## Polling

A webhook needs the other app to reach your machine. When it cannot, such as behind a firewall and without a tunnel, `poll` turns it around: Kombinat runs a command that lists the app's items, and each new item starts a run as a request would:

```yaml
poll: gh pr list --search review-requested:@me --json number,title,url --jq '.[] | {id: .url, body: .}'
pollMinutes: 2
```

`poll` is a shell command that lists what there is to work on, one JSON object per line:

```json
{ "id": "https://github.com/acme/app/pull/42", "body": { "number": 42, "title": "Fix the login" } }
```

- `id` tells the items apart, as text or a number. Kombinat remembers the ids it has seen, and each new one starts a run, as a request does.
- `body` is what goes into the prompt, as text or any JSON. Without it, the agent gets the whole line.
- `conversation` is optional. Items with the same `conversation` go to one run, as the requests of a [conversation](#conversations) do: the first starts it, and each later one is sent to it as a follow-up message. For example, with the pull request as the `conversation`, every new comment on it continues the same run.

The command should print the whole current list each time, such as every open pull request, not only the new ones. Kombinat remembers the ids it has seen and starts a run only for a new one.

The command runs every `pollMinutes`, 5 by default, in the folder with `routines/`, with `/bin/sh -c`, `KOMBINAT_REPO`, `PATH` and `KOMBINAT_ROUTINE` as a [check](hooks.md#check) does, and has 3 minutes. `webhookGate` does not run for polled items, since no request comes in. Do its work in the command: print only the items that should start a run, with the `body` and the `conversation` you want. The routine needs no `webhook: true`, and without it no request from outside starts it.

- The first poll only notes the items that are there. Runs start for the items that appear after it.
- A run that an item starts has the trigger `poll`, and its prompt ends with the item, called the new item of a poll. A follow-up of a conversation reaches the agent as a new item from its poll.
- New items wait in the queue with the webhooks, start one by one, oldest first, and show in the [call log](#call-log) as "Polled", where a request shows the status of its answer.
- When the queue is full, the items that do not fit stay new, and a later poll takes them.
- Kombinat remembers the id of every item the command still prints. Of the items it no longer prints, such as closed pull requests, it remembers the newest 1,000. So an item that disappears and comes back starts no second run, unless more than 1,000 others disappeared after it.
- The ids are saved after the runs start. If the daemon stops in between, the next poll starts those items again, so an item can start a run twice but is never lost.
- A disabled routine is not polled, and the items that appear meanwhile start runs once it is enabled.
- A command that exits with another code than 0, takes more than 3 minutes or prints a line that is not a JSON object with an `id` starts nothing. Instead, a run fails before its agent starts, with the command's output as "Poll" in its transcript, so a broken poll shows in the Inbox and reaches `after`. Of several failures in a row, only the first fails a run.

The ids are kept on this machine in `polls/<routine>.json` of the state folder. Delete the file to start over: the next poll notes the items again.
