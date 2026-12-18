---
title: Memory
description: Let a routine keep notes from one run to the next, such as what it already did and where to start next time.
---

With `memory: true`, a routine keeps notes for its next runs. Notes can hold the issues it filed, how to sign in to the app or where to start next time. Memory is off by default.

## Turn on memory

```markdown
---
name: triage-issues
schedule: '0 9 * * 1-5'
cwd: ~/projects/app
memory: true
---

Label the new issues on GitHub and file the bugs you can reproduce.
```

Memory works with the `claude` and `codex` agents. A `command` routine can't have it.

## How the notes work

1. Kombinat adds the notes to the prompt of each run, below a `## Memory` heading. It asks the agent to follow them.
2. When the notes need to change, the agent ends its last message with the new notes in full. They go between a `<routine-memory>` line and a `</routine-memory>` line.
3. Kombinat saves the notes and takes them out of the message.

Kombinat asks the agent to keep the notes under 200 lines. Replies to a run get the notes as they are now and can update them too.

## Where the notes are kept

The notes stay on this machine in `~/.kombinat/memory/<routine>.md`, not in git. Notes can be up to 20,000 characters. When a run writes longer notes, Kombinat cuts them at the last full line under the limit.

## Edit the notes

Edit the file in an editor, or edit or clear the notes in the dashboard. If you save notes in the dashboard while a run is at work, your notes win over the ones that run ends with.
