---
title: Updating
description: How changes to your routines go live, how to update Kombinat, and how to move from the old @danilqa/kombinat package.
---

Merged changes to your routines go live on their own within 5 minutes. To update Kombinat itself, bump its version in `package.json`.

## Your routines

The daemon runs `git pull` in its folder every 5 minutes, so merged changes go live on their own. It pulls only when the checkout is on `main` and has no local changes.

- To change the interval or the branch, set `KOMBINAT_PULL_MINUTES` or `KOMBINAT_PULL_BRANCH`, see [Environment variables](/docs/reference/environment).
- Only the installed daemon pulls. `kombinat serve` in the foreground does not, unless you set `KOMBINAT_MANAGED=1`.
- To pull once by hand, the same way, run `pnpm kombinat pull`.

## Kombinat

To update Kombinat, bump `kombinat` in `package.json`, for example with a Renovate or Dependabot PR.

When the lockfile changes, the daemon installs dependencies with pnpm, npm or Yarn, then restarts. Running routines are not interrupted.

Both dashboards tell you when a new version is out.

## Move from @danilqa/kombinat

Up to 0.2.2, Kombinat was published as `@danilqa/kombinat`. To move to `kombinat`:

1. Replace the dependency in `package.json`.
2. Install it.
3. Run `pnpm kombinat install` again.

:::caution
Until you run `install` again, the daemon's launchd job points into the old package folder, which the install removes. The daemon then misses the new version and doesn't start after a reboot.
:::
