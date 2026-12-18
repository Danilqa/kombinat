---
title: Security
description: Who can use the Kombinat dashboard, what agents may do, and how to keep routines that read outside text safe.
---

The dashboard has no login, and agents can do whatever their routine's permissions allow. Read this page before you open the dashboard to other people or let a routine read issues, chats or webhooks.

## The dashboard

- The dashboard listens only on localhost and has no login. Other users of the same machine can open it.
- Anyone who opens it can start a routine with any prompt they write. They can also message the agent of a run, finished or still at work. The agent then works in the routine's folder, with the routine's permissions.
- On a run that was blocked from actions, anyone who opens it can also allow those actions. The reply then does what was blocked, beyond the routine's permissions. The routine's settings stay as they are.
- Web pages from other sites can't start runs or send messages through it.
- To open it from another machine, use SSH or Tailscale Serve, and limit who can reach it. See [Remote access](/docs/remote-access).

## Approval

Anyone who opens the dashboard can approve or decline a result that waits before a routine with [`approval: true`](/docs/runs/approval). So can a program on the same machine, an agent with shell access too, since the dashboard has no login.

:::caution
Approval is a pause for you to read a result. It is not a barrier against an agent that tries to get past it.
:::

## Agent permissions

- Each routine sets its own permission mode, see [Agents](/docs/routines/agents).
- By default, Claude Code is denied anything that needs approval, and Codex writes only in its workspace.
- `bypassPermissions` and `danger-full-access` let the agent do anything your user can.

## Outside text

Outside text, such as issues, support chats or a webhook body, can steer the agent that reads it. To keep such a routine safe:

- Give it the narrowest permissions.
- Let it open pull requests, but not merge them.
- Check webhook requests with a `webhookGate`, see [Webhooks](/docs/runs/webhooks).

A routine that [polls](/docs/runs/polling) has no gate. Have its command print only what the agent needs, from senders you trust.

## Updates from git

The daemon runs `git pull` every 5 minutes and installs dependencies when the lockfile changes. Whatever is merged into `main` runs on the machine, so protect `main` with review. See [Updating](/docs/updating).

## Network

Kombinat has no telemetry. The daemon makes one network call of its own. Installed from npm, it asks the GitHub API for newer releases, at most once an hour.

Everything else comes from the tools it starts: git, your package manager, the agents and your routines' commands. The dashboard's fonts ship with Kombinat.

## Logins

Claude Code and Codex run on your subscription login. Kombinat removes the API key variables from their environment, see [Variables Kombinat removes](/docs/reference/environment#variables-kombinat-removes).

Check the terms of your plan before your team shares one subscription login.
