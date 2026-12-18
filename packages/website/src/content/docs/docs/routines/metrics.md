---
title: Metrics
description: Have each run report numbers that you name, such as pull requests opened, and get them in the after hook and the API.
---

A run's status says whether the agent finished, not what it got done. With `metrics`, each run also reports numbers that you name, such as the pull requests it opened.

## Name the numbers

```markdown
---
name: fix-flaky-tests
schedule: '0 2 * * *'
cwd: ~/projects/app
metrics: pullRequests, issuesFiled
---

Find the flaky tests of the last week. Fix the ones you can and open a pull request for each.
File an issue for each one you can't fix.

pullRequests counts the pull requests you opened, issuesFiled the issues you filed.
```

- A name holds letters, digits and `_`, and starts with a letter.
- Separate the names with commas. A routine has at most 12, and each name only once.
- Say in the prompt what each number counts when its name does not.

## How a run reports them

Kombinat asks the agent to end its last message with the numbers as one JSON object. The object goes between a `<run-metrics>` line and a `</run-metrics>` line. Each value is a number, and 0 when there is nothing to count. Kombinat saves the numbers with the run and takes them out of the message.

- A number that the agent left out, or a value that is not a number, is not saved.
- A run that failed before its last message has no numbers.
- Replies to a run do not change its numbers.

## Where they go

- The [`after` hook](/docs/hooks#after) and `kombinat run` get them as `metrics` in the run's JSON.
- `GET /api/insights` returns the sums.
