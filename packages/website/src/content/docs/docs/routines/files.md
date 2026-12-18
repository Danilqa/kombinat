---
title: Routine files
description: Where routine files live, what goes in them, how to write the prompt and how to check a file with kombinat validate.
---

A routine is one markdown file in the `routines/` folder of your project. Its frontmatter holds the settings, and the rest of the file is the prompt the agent gets on each run.

## Where routines live

- Your routines folder is the folder that holds `package.json` and `routines/`. Run every `kombinat` command there.
- Each routine is one `.md` file directly in `routines/`. To use another folder, set `KOMBINAT_ROUTINES_DIR`, see [Environment variables](/docs/reference/environment).
- The file name is the routine's name, so `routines/fix-e2e-tests.md` is the routine `fix-e2e-tests`.
- A name holds lowercase letters, digits and `-`, and starts with a letter or a digit.
- `routines/defaults.yaml` can give every routine the same `after` hook, see [Default after hook](/docs/hooks#default-after-hook).

Keep the routines folder in git. The daemon pulls it every 5 minutes, so a change merged to `main` goes live on its own. See [Updating](/docs/updating).

The daemon reads the files again at each check, every 30 seconds. So a change applies without a restart.

The dashboard can also write a routine file for you from a template. It never overwrites a file that exists, so commit the new file to keep it in git.

:::caution
If one routine file has an error, the daemon loads no routines until you fix it. Run `kombinat validate` after each change.
:::

## What a file holds

A file starts with frontmatter between two `---` lines. Each setting is one `key: value` line, and a line that starts with `#` is a comment. A value can be in single or double quotes.

Below the frontmatter comes the prompt. The prompt can't be empty, and `cwd` is the only setting you must set. See [Settings](/docs/routines/settings) for all of them.

```markdown
---
name: fix-e2e-tests
description: Finds the failing e2e test and fixes it
schedule: '30 11 * * *'
cwd: ~/projects/app
agent: claude
model: claude-opus-5-5
fallbackModel: claude-sonnet-5-5
effort: high
timeoutMinutes: 55
worktree: true
before: pnpm install --frozen-lockfile
onAgentGiveUp: fail
---

1. Open the latest failed run of the e2e workflow on GitHub.
2. Find the test that failed and why it failed.
3. Fix the test or the code, run the test again and open a pull request.

If no e2e run failed since yesterday, answer "No failed e2e runs." and stop.
```

This routine runs every day at 11:30 local time. Each run works in a [worktree](/docs/routines/worktrees) of `~/projects/app`, so it never touches your checkout. `name` is optional, but when you set it, it must match the file name.

## Write the prompt

Nobody answers questions during a run. Kombinat tells the agent this too, but write the prompt so the agent never has to ask.

- Say what to do, step by step, and when to stop.
- Say what to answer when there is nothing to do. Start that answer with "No" or "Nothing", such as "No open incidents." Kombinat then counts the run as one without findings, see [`startsWhen: has-findings`](/docs/runs/chains#when-the-next-routine-starts).
- When the agent may have to stop on an error, add [`onAgentGiveUp: fail`](/docs/routines/agents#onagentgiveup). Then such a run fails instead of succeeding.

## Write routines with Claude Code

The Kombinat plugin gives Claude Code skills for Kombinat. They write routines and webhook gates, and find out why a run failed. They also review your routines and move your cron jobs over. Add the plugin in Claude Code:

```text
/plugin marketplace add Danilqa/kombinat
/plugin install kombinat@kombinat
```

Then ask for what you need, such as a new routine. Or type a skill's name, such as `/kombinat:write-routines`.

Every commit to `main` is a new version of the plugin. To get the latest skills, run this in a terminal and restart Claude Code:

```bash
claude plugin marketplace update kombinat
claude plugin update kombinat@kombinat
```

## Check your files

```bash
npx kombinat validate
```

`validate` checks every routine file and `routines/defaults.yaml`. It reports:

- settings it does not know, such as `scheduel`, with the setting you may have meant
- settings set twice
- the first wrong value in each file
- a `startsAfter` that names a missing routine or makes a loop

When all is well, it prints how many routines are fine. Otherwise it prints each problem and exits with code 1.

The daemon doesn't warn about unknown or repeated settings. So run `validate` after you edit a routine.
