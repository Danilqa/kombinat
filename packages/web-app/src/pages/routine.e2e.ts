import { expect, test } from 'e2e/web-app';

test("shows a routine's settings, runs, skipped runs and prompt", async ({ page, kombinat }) => {
  kombinat.addRoutine({
    name: 'triage-sentry',
    description: 'Triages new Sentry issues',
    schedule: '0 8 * * 1-5',
    effort: 'medium',
    timeoutMinutes: 30,
    maxBudgetUsd: 2,
    maxBudgetTokens: '1.5M',
    webhook: true,
    prompt: '## Steps\n\nFix the issue that affects the most users.',
  });
  const run = kombinat.addRun({ routine: 'triage-sentry', status: 'failed' });
  kombinat.addSkip('triage-sentry', 'concurrency_limit');
  await page.goto('/');

  await page
    .getByRole('row', { name: /triage-sentry/ })
    .getByText('Triages new Sentry issues')
    .filter({ visible: true })
    .click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('triage-sentry');
  await expect(page.getByText('Effort medium')).toBeVisible();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Timeout
    - definition: 30 min
    - term: Budget
    - definition: $2.00 or 1.5M tokens
    - term: File
    - definition: routines/triage-sentry.md
    - term: Webhook
    - definition: POST /api/routines/triage-sentry/webhook
  `);
  await expect(page.getByRole('row', { name: new RegExp(`Failed ${run.id}`) })).toBeVisible();
  await expect(page.getByRole('row', { name: /concurrency limit/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Prompt' }).click();
  await expect(page.getByRole('heading', { name: 'Steps' })).toBeVisible();
});

test('keeps the open tab in the URL', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'triage-sentry', prompt: '## Steps\n\nFix the top issue.' });
  await page.goto('/routines/triage-sentry');

  await page.getByRole('tab', { name: 'Prompt' }).click();
  await expect(page).toHaveURL(/\/routines\/triage-sentry\?tab=prompt$/);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Prompt' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Steps' })).toBeVisible();

  await page.getByRole('tab', { name: /^Runs/ }).click();
  await expect(page).toHaveURL(/\/routines\/triage-sentry$/);
  await page.goto('/routines/triage-sentry?tab=webhooks');
  await expect(page.getByRole('tab', { name: /^Runs/ })).toHaveAttribute('aria-selected', 'true');
});

test('a routine without memory has no Memory tab', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'one-off' });
  kombinat.addRoutine({ name: 'turned-off', memory: false });
  kombinat.addRoutine({ name: 'disk-cleanup', agent: 'command', command: 'echo done' });
  for (const name of ['one-off', 'turned-off', 'disk-cleanup']) {
    await page.goto(`/routines/${name}`);
    await expect(page.getByRole('tab', { name: 'Prompt' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Memory' })).toBeHidden();
  }
});

test('shows the command a routine polls with and how often', async ({ page, kombinat }) => {
  kombinat.addRoutine({
    name: 'review-requests',
    poll: 'node scripts/list-review-requests.mjs',
    pollMinutes: 2,
  });
  await page.goto('/');

  const row = page.getByRole('row', { name: /review-requests/ });
  await expect(row.getByRole('img', { name: 'Polls for new items' })).toBeVisible();
  await row.getByRole('link', { name: 'review-requests' }).click();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Poll
    - definition: node scripts/list-review-requests.mjs
    - term: Polled
    - definition: Every 2 minutes
  `);
  await expect(page.getByRole('tab', { name: 'Webhooks 0' })).toBeVisible();
});

test('keeps the tabs under the pointer when a shorter tab opens, and the runs as they were', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', prompt: 'Sort the inbox.' });
  for (let index = 1; index < 40; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.goto('/routines/inbox-triage');
  await expect(page.getByRole('tab', { name: 'Runs 39' })).toBeVisible();
  const tabs = page.getByRole('tablist');
  await tabs.evaluate(list => window.scrollTo(0, list.getBoundingClientRect().top + scrollY - 200));
  const top = async () => (await tabs.boundingBox())?.y;
  const shown = await top();

  await page.getByRole('tab', { name: 'Prompt' }).click();
  await expect(page.getByText('Sort the inbox.')).toBeVisible();
  expect(await top()).toBe(shown);
  await page.getByRole('tab', { name: /^Queue/ }).click();
  expect(await top()).toBe(shown);
  await page.getByRole('tab', { name: /^Runs/ }).click();
  expect(await top()).toBe(shown);
});

test('loads older runs page by page as you scroll a long history', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  const newest = kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(5) });
  for (let index = 2; index < 120; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  const oldest = kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(600) });
  await page.goto('/routines/inbox-triage');

  const table = page.getByRole('table');
  await expect(table.getByRole('row', { name: new RegExp(newest.id) })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Runs 120' })).toBeVisible();
  await expect(table).toHaveAttribute('aria-rowcount', '121');
  const oldestRow = table.getByRole('row', { name: new RegExp(oldest.id) });
  await expect(async () => {
    await page.keyboard.press('End');
    await expect(oldestRow).toBeVisible({ timeout: 1000 });
  }).toPass();
  expect(await table.getByRole('row').count()).toBeLessThan(60);
});

test('loads older runs when the list is fetched again while they are on their way', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  kombinat.addRoutine({ name: 'nightly-digest' });
  for (let index = 1; index < 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  const oldest = kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(600) });
  await page.route(
    /\/api\/runs\?.*cursor=/,
    async route => {
      await page.waitForResponse(response =>
        response.url().endsWith('/api/runs?routine=inbox-triage'),
      );
      await route.continue();
    },
    { times: 1 },
  );
  const changeStream = page.waitForResponse('**/api/events');
  await page.goto('/routines/inbox-triage');
  await changeStream;
  const table = page.getByRole('table');
  await expect(table).toHaveAttribute('aria-rowcount', '61');

  const olderRuns = page.waitForRequest(/cursor=/);
  await page.keyboard.press('End');
  await olderRuns;
  kombinat.addRun({ routine: 'nightly-digest' });

  const oldestRow = table.getByRole('row', { name: new RegExp(oldest.id) });
  await expect(async () => {
    await page.keyboard.press('End');
    await expect(oldestRow).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test('explains that a routine does not exist', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'inbox-triage' });
  kombinat.addRun({ routine: 'inbox-triage' });
  await page.goto('/routines/nightly-digest');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('nightly-digest');
  await expect(page.getByRole('alert')).toHaveText('Unknown routine nightly-digest');
  const runs = await page.request.get('/api/runs?routine=nightly-digest%2F..%2Finbox-triage');
  expect(runs.status()).toBe(404);
});

test('keeps the breadcrumbs, the section and its table header stacked as the page scrolls', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 0; index < 30; index++) kombinat.addSkip('inbox-triage', 'concurrency_limit');
  await page.goto('/routines/inbox-triage');
  const section = page.getByRole('heading', { name: 'Skipped runs' });
  await expect(section).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const breadcrumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(breadcrumbs).toBeInViewport();
  await expect(section).toBeInViewport();
  const breadcrumbsBox = await breadcrumbs.boundingBox();
  const sectionBox = await section.boundingBox();
  expect(sectionBox?.y).toBeGreaterThan((breadcrumbsBox?.y ?? 0) + (breadcrumbsBox?.height ?? 0));
  const sectionBottom = (sectionBox?.y ?? 0) + (sectionBox?.height ?? 0);
  const headerTops = await page
    .locator('th', { hasText: /^Skipped at$/ })
    .evaluateAll(cells => cells.map(cell => cell.getBoundingClientRect().top));
  expect(headerTops.filter(top => top > sectionBottom && top < sectionBottom + 32)).toHaveLength(1);
});

test('shows the check of a routine and what it printed when it found nothing to do', async ({
  page,
  kombinat,
}) => {
  const check =
    'n=$(gh pr list --json number --jq length); echo "Waiting for review: $n"; [ "$n" -gt 0 ] || exit 78';
  kombinat.addRoutine({ name: 'pr-review-sweep', schedule: '*/15 * * * *', check });
  kombinat.addSkip('pr-review-sweep', 'nothing_to_do', 'Waiting for review: 0');
  kombinat.addSkip('pr-review-sweep', 'already_running');
  await page.goto('/routines/pr-review-sweep');

  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Check
    - definition: ${JSON.stringify(check)}
  `);
  await expect(page.getByRole('row').filter({ hasText: /^.+ago.+ago/ })).toHaveText([
    /already running$/,
    /nothing to doWaiting for review: 0$/,
  ]);
});
