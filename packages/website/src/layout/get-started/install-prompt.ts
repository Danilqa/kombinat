import { REPO_URL } from '../../constants';

export const INSTALL_PROMPT = `Set up Kombinat for me: ${REPO_URL}
It runs markdown routines with Claude Code or Codex on a schedule, on this machine.

1. Check that Node 24 or newer is installed and that Claude Code or Codex is logged in. If one is missing, tell me how to get it and stop.
2. Ask me where to keep my routines. Unless I name a folder, run \`npx kombinat init my-routines\` in my home folder.
3. Ask me what I want to automate and how often. If I have no idea, offer the example routines/weather-example-routine.md, which tells me every weekday at 8:00 whether I need an umbrella, and keep it.
4. Write my routine as one markdown file in routines/, its settings on top and its task below, the way the example routines and the README's "Writing a routine" section show. Then run \`npx kombinat validate\`.
5. Run it once with \`npx kombinat run <name>\` and show me what it answered.
6. Start the dashboard with \`npx kombinat serve\` and give me http://localhost:7433. Ask me before you run \`npx kombinat install\`, which keeps it running in the background and after reboots.`;
