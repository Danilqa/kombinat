---
title: Webhooks
description: Let Linear, GitHub or any other app start a Kombinat routine with a POST request, check requests with a gate and tie follow-ups to one run.
---

A webhook lets another app, such as Linear or GitHub, start a routine with a request. The request body goes into the prompt. Use it when a routine should react to an event in that app.

The other app has to reach your machine. When it cannot, such as behind a firewall and without a tunnel, use [polling](/docs/runs/polling) instead.

## Turn on webhooks

Add `webhook: true` to the routine:

```markdown
---
name: review-pr
cwd: ~/projects/app
webhook: true
---

Review the pull request below and leave your comments on GitHub.
```

A POST request to `/api/routines/<name>/webhook` then starts the routine. Its body is added to the end of the prompt:

```bash
curl -X POST http://localhost:7433/api/routines/review-pr/webhook -d '{"pullRequest": 42}'
```

The agent gets only the body, not the headers or the query string. Each request starts one run, whatever the routine's [`runs`](/docs/runs/several-runs) says. The run has the trigger `webhook`.

## Responses

| Status | When                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------- |
| `200`  | The run started or is queued: `{"ok":true,"runId":"…"}`, or the gate ignored the request: `"runId":null` |
| `401`  | The gate rejected the request                                                                            |
| `404`  | The routine has no `webhook: true`                                                                       |
| `409`  | The routine is disabled                                                                                  |
| `413`  | The body is over 256 KB                                                                                  |
| `429`  | 100 requests and polled items already wait in the queue                                                  |
| `504`  | The gate took longer than 3 seconds                                                                      |

## Requests while the routine runs

While the routine runs, new requests wait in its queue, with its scheduled times and [polled items](/docs/runs/polling). They start one by one, oldest first. See [The queue](/docs/runs#the-queue).

## Gate

`webhookGate` is an optional shell command that decides about each request first. Use it to check the sender's signature or to skip events. It needs `webhook: true`.

- It runs in your routines folder.
- It gets the body on stdin.
- It gets the headers as JSON in `KOMBINAT_WEBHOOK_HEADERS`.
- It has 3 seconds.

Its exit code decides what happens:

| Exit code | Result                                                                     |
| --------- | -------------------------------------------------------------------------- |
| `0`       | The run starts. What the command prints, if anything, replaces the body    |
| `78`      | No run. The answer is `200`, with what the command prints if it is JSON    |
| `79`      | The request belongs to a conversation, see [Conversations](#conversations) |
| Other     | No run. The answer is `401`                                                |

### Example: new Linear issues only

To run only for new Linear issues:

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

The gate:

1. rejects requests with a wrong signature or older than a minute
2. skips everything but new issues
3. prints only the fields the agent needs

The prompt stays short and holds only the issue.

Keep secrets in `KOMBINAT_` variables, such as `KOMBINAT_LINEAR_SECRET`, so that the installed daemon gets them. See [Set them for the daemon](/docs/reference/environment#set-them-for-the-daemon).

## Conversations

Some requests belong together, such as the messages of one Linear agent session or the comments on one pull request. A gate ties them to one run. It exits with `79` and prints a key for the conversation and the message for the agent as JSON:

```json
{ "conversation": "<key>", "message": "…" }
```

- The first message of a conversation starts a run, as a request body would. The run keeps the key.
- A later message with the same key continues that run, as a [message to the run](/docs/how-it-works#messages-to-a-run) does. The agent resumes its session. The agent is told that the message came from a webhook. The hooks do not run again.
- When that run has no session to continue, the message starts a new run, which takes over the key. This happens for a run of the `command` agent, or one that failed before its agent started.
- While the routine runs, messages wait in the queue with the other webhook requests. They continue their run once the routine is free.
- `runId` in the answer is the run that the message continues or starts. A queued message gets the run it is expected to continue. This can miss when a run still at work ends without a session.

Keys belong to one routine. The key is kept on its run, so once the run is deleted, the next message starts a new one. Gate output after exit `79` that is not such JSON answers `401`.

### Example: one run per Linear agent session

To keep one run per Linear agent session, check the signature as above, then:

```ts
// scripts/check-linear-agent.ts
const event = JSON.parse(body.toString());
if (event.type !== 'AgentSessionEvent') process.exit(78);
const message = event.action === 'created' ? event.promptContext : event.agentActivity?.body;
if (!message) process.exit(78);
console.log(JSON.stringify({ conversation: event.agentSession.id, message }));
process.exit(79);
```

The session's first event starts a run with the issue's context. Each message written to the agent in that session continues it.

## Call log

The daemon logs the calls of each routine and its [polled](/docs/runs/polling) items. For each call it keeps:

- when it came
- the status of the answer, or "Polled" for a polled item
- what it did, such as the run it started or why the gate rejected it
- its whole body

It keeps the last 100 calls of each routine in `~/.kombinat/webhooks/<routine>/`. When you delete old runs, older calls go too, see [Run history](/docs/how-it-works#run-history). Requests to a routine without `webhook: true`, and bodies over 256 KB, are not logged.

## Security

:::caution
A webhook body is outside text, and it can steer the agent. Check requests with a gate, and give the routine the narrowest permissions. See [Security](/docs/security).
:::
