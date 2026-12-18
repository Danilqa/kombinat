---
title: Approval
description: Make a Kombinat routine in a chain wait until you approve, change or decline the result of the run before it.
---

Approval makes the next routine of a [chain](/docs/runs/chains) wait for you. You read the result of the run before it, then approve it, ask for changes or decline it. Use it when a person should read a result before it goes on, such as release notes.

## Turn on approval

Add `approval: true` to a routine with `startsAfter`:

```markdown
---
name: release-notes
cwd: ~/projects/app
startsAfter: pr-review-sweep
approval: true
---

Draft the release notes from the review below.
```

`approval` needs `startsAfter`, the routine whose result you approve.

## Decide on a result

When a run of `pr-review-sweep` ends as `startsWhen` asks, `release-notes` does not start. The result waits for your decision in the dashboard. You can approve it, ask for changes or decline it:

| Decision        | What happens                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| Approve         | Starts `release-notes` with the result you approved and your note, if you write one, below its prompt |
| Ask for changes | Sends your note to the run of `pr-review-sweep`, which continues its session                          |
| Decline         | Starts nothing. The note is optional                                                                  |

Once you approve, the start waits while `release-notes` runs or all run slots are taken. The run it starts has the trigger `chain`.

Once you ask for changes, the run shows Revising while it works. Its newest answer is then the result you review. A note is required. A `command` run has no session, so it cannot be asked for changes.

## Limits

- You can approve once the run is done, and only while `release-notes` is enabled.
- A run that waits for your decision is kept, whatever the run retention says.
- If you remove `approval` or change `startsAfter` while a result waits, that result is dropped and starts nothing.

:::caution
Approval keeps a routine from starting by itself. It does not lock the routine. A run by hand, its schedule and its webhook still start it. Anyone who can reach the dashboard can also send the decision, see [Security](/docs/security#approval).
:::
