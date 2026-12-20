import { expect, test } from 'e2e/web-app';

test('shows the routines that start before and after a routine, in a chain with their last runs', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks', schedule: '0 2 * * *' });
  kombinat.addRoutine({ name: 'pr-review-sweep', startsAfter: 'night-agent-tasks' });
  kombinat.addRoutine({
    name: 'write-release-notes',
    startsAfter: 'pr-review-sweep',
    startsWhen: 'has-findings',
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    status: 'succeeded',
    startedAt: time.minutesAgo(90),
    endedAt: time.minutesAgo(60),
    resultText: 'Opened 3 pull requests.',
  });
  await page.goto('/routines/pr-review-sweep');

  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Starts after
    - definition:
      - link "night-agent-tasks"
      - text: ", when it succeeds"
    - term: Then runs
    - definition:
      - link "write-release-notes"
      - text: ", when it has findings"
  `);
  await expect(page.getByRole('heading', { name: 'Flow', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open flow' })).toHaveAttribute(
    'href',
    '/flows/night-agent-tasks',
  );
  const chain = page.getByRole('list', { name: 'Routines in the order they start' });
  await expect(chain).toMatchAriaSnapshot(`
    - listitem:
      - link "night-agent-tasks Daily at 02:00"
    - listitem:
      - text: when it succeeds pr-review-sweep After night-agent-tasks
    - listitem:
      - text: when it has findings
      - link "write-release-notes After pr-review-sweep"
  `);
  const lastRunsToggle = page.getByRole('button', { name: 'Last runs' });
  const lastRuns = page.getByRole('list', { name: 'Last runs' });
  await expect(page.getByRole('main')).toContainText('1 succeeded · 2 not run yet');
  await expect(lastRuns).toBeHidden();
  await lastRunsToggle.click();
  await expect(lastRunsToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(lastRuns.getByRole('link', { name: /night-agent-tasks Succeeded/ })).toContainText(
    'Opened 3 pull requests.',
  );
  await expect(lastRuns.getByRole('listitem').filter({ hasText: 'pr-review-sweep' })).toHaveText(
    'pr-review-sweepNo runs yet',
  );

  await chain.getByRole('link', { name: /write-release-notes/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('write-release-notes');
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Starts after
    - definition:
      - link "pr-review-sweep"
      - text: ", when it has findings"
  `);
});

test('folds the last runs open and shut, moving what is below with it', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks', schedule: '0 2 * * *' });
  kombinat.addRoutine({ name: 'pr-review-sweep', startsAfter: 'night-agent-tasks' });
  await page.goto('/routines/pr-review-sweep');
  const toggle = page.getByRole('button', { name: 'Last runs' });
  const tabs = page.getByRole('tablist');
  const readTabsTop = () =>
    tabs.evaluate(
      list =>
        new Promise<number>(resolve =>
          requestAnimationFrame(() => resolve(list.getBoundingClientRect().top)),
        ),
    );
  const shut = await readTabsTop();

  await toggle.click();
  const opening = await readTabsTop();
  await expect(async () => expect(await readTabsTop()).toBeGreaterThan(opening)).toPass();
  await expect(async () => {
    const top = await readTabsTop();
    expect(await readTabsTop()).toBe(top);
  }).toPass();
  await toggle.click();
  const closing = await readTabsTop();

  expect(closing).toBeGreaterThan(shut);
  await expect(async () => expect(await readTabsTop()).toBe(shut)).toPass();
});
