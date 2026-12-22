import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listAffectedJobs, readWorkspace } from './affected.js';

const workspace = readWorkspace(import.meta.dirname);

const CASES = [
  ['a shared package', ['packages/domains/run/status.ts'], ['e2e', 'website']],
  ['a helper', ['packages/utils/cron.ts'], ['e2e', 'website']],
  ['the dashboard', ['packages/web-app/src/app.tsx'], ['e2e', 'website']],
  ['a component', ['packages/design-system/table/table.tsx'], ['e2e', 'website']],
  ['the daemon', ['packages/cli/src/server.ts'], ['e2e']],
  ['the terminal, which the cli bundles', ['packages/tui/src/app.ts'], ['e2e']],
  ['a spec', ['packages/web-app/src/pages/run.e2e.ts'], ['e2e']],
  ['a fixture of the specs', ['packages/e2e/web-app/fixtures/kombinat.ts'], ['e2e']],
  ['the site', ['packages/website/src/pages/index.astro'], ['website']],
  ['a page of the docs', ['packages/website/src/content/docs/docs/hooks.md'], ['website']],
  ['a story', ['packages/design-system/table/table.stories.tsx'], ['website']],
  ['the guideline that Storybook shows', ['packages/design-system/DESIGN_SYSTEM.md'], ['website']],
  ['a screenshot', ['packages/e2e/visual/screenshots/desktop/home.png'], ['website']],
  ['a unit test', ['packages/cli/src/config.test.ts', 'packages/domains/run/status.test.ts'], []],
  ['the promo video and the skills', ['packages/promo/src/main.tsx', 'packages/skills/x.md'], []],
  ['the READMEs', ['README.md', 'packages/domains/README.md'], []],
  ['the examples and the images', ['example/routines/a.md', '.github/assets/banner.png'], []],
  ['the lockfile', ['pnpm-lock.yaml'], ['e2e', 'website']],
  ['a workflow', ['.github/workflows/ci.yml'], ['e2e', 'website']],
  ['a root file that no rule names', ['something.new'], ['e2e', 'website']],
  ['one file that counts among some that do not', ['README.md', 'packages/cli/src/a.ts'], ['e2e']],
  ['nothing', [], []],
];

for (const [change, files, jobs] of CASES) {
  test(`${change} runs ${jobs.length === 0 ? 'no slow job' : jobs.join(' and ')}`, () => {
    assert.deepEqual(listAffectedJobs(files, workspace), jobs);
  });
}
