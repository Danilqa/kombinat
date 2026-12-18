---
title: Accounts
description: Run routines on more than one Claude or Codex login, such as work and personal, each with its own plan and limits.
---

An account is a Claude or Codex login that a routine runs on. With a work and a personal login, give each routine the one it should use. Then home routines don't use up the work plan.

## Sign in to an account

1. In your routines folder, sign in once for each account:

   ```bash
   npx kombinat login personal                # signs in to Claude in ~/.claude-personal
   npx kombinat login personal --agent codex  # signs in to Codex in ~/.codex-personal
   ```

2. Add `account: personal` to a routine:

   ```markdown
   ---
   name: find-discounts
   schedule: '0 8 * * 6'
   cwd: ~/
   account: personal
   ---

   Look for discounts on the items in my wish list.
   ```

The routine then runs `claude` with `CLAUDE_CONFIG_DIR=~/.claude-personal`, or `codex` with `CODEX_HOME=~/.codex-personal`. Replies to its runs use the same login.

## Account names

- A name holds letters, digits, `.`, `_`, `@`, `+` and `-`, such as `work` or `me@example.com`.
- It starts with a letter or a digit and has at most 64 characters.
- Without `account`, a routine runs on the machine's own login, called `primary`. `account: primary` does the same.
- A `command` routine can't have an account.

## Plans and limits

Each account has its own plan and its own limits. A run waits only for the limit of its own account, see [Usage limits](/docs/runs/retries#usage-limits).

## When a login fails

A run fails when its account is not signed in or its login expired. The error says how to sign in again. Kombinat never moves a routine to another account by itself.
