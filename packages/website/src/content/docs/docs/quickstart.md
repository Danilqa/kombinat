---
title: Quickstart
description: Install Kombinat, try an example routine and open the dashboard in a few minutes.
---

Set up a folder of routines, try one in the terminal and start the daemon with its dashboard.

## Before you start

You need Node 24 and Claude Code or Codex, logged in. On Linux, also read [Linux](/docs/linux).

## Set up Kombinat

1. Create a folder with example routines.

   ```bash
   npx kombinat init my-routines
   ```

   It adds a `package.json`, a `routines/` folder with example routines, a `README.md` and a `.gitignore`, and installs the dependencies. In an existing repo, run `npx kombinat init` in its root, or `pnpm dlx kombinat init` if it uses pnpm. It never overwrites a file, and it adds no examples to a `routines/` folder that already has routines.

2. Try a routine in this terminal.

   ```bash
   cd my-routines
   npx kombinat run hello-example-routine
   ```

   The agent says hello, and the command prints the finished run as JSON.

3. Start the daemon.

   ```bash
   npx kombinat serve
   ```

   Open <http://localhost:7433> to see the dashboard.

4. To keep it running in the background and after reboots, stop it and install it as a service.

   ```bash
   npx kombinat install
   ```

Run every `kombinat` command from your routines folder, the folder that holds `routines/`. With pnpm, use `pnpm kombinat`, and with Yarn, `yarn kombinat`.

## Add your own routine

Add a markdown file to `routines/`, or let the dashboard write one from a template. The daemon picks up the new file without a restart. See [Routine files](/docs/routines/files).

Check your files after each change:

```bash
npx kombinat validate
```
