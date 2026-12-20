import { expect, test } from 'e2e/web-app';

const DAY_MINUTES = 24 * 60;

const tokens = (millions: number) => ({
  input: 1000 * millions,
  output: 9000 * millions,
  cacheWrite: 90_000 * millions,
  cacheRead: 900_000 * millions,
});

test('compares the last 7 days with the days before and ranks the routines by tokens', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRoutine({ name: 'release-notes' });
  kombinat.addRoutine({ name: 'disk-cleanup', agent: 'command', command: 'echo done' });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(5),
    tokens: tokens(2),
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    status: 'failed',
    startedAt: time.minutesAgo(4),
    tokens: tokens(1),
  });
  kombinat.addRun({ routine: 'release-notes', startedAt: time.minutesAgo(3), tokens: tokens(1) });
  kombinat.addRun({ routine: 'disk-cleanup', startedAt: time.minutesAgo(2) });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(8 * DAY_MINUTES),
    tokens: tokens(2),
  });
  await page.goto('/');

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Insights' })
    .click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Insights');
  const stats = page.getByRole('main').locator('dl').first();
  await expect(stats).toContainText('Tokens4M+100% vs prior 7 days');
  await expect(stats).toContainText('Runs4+300% vs prior 7 days');
  await expect(stats).toContainText('Failed125% of finished runs');
  await expect(stats).toContainText('Average run time5m 0sSame as prior 7 days');
  await expect(page.getByRole('img', { name: /: 4 runs, 1 failed$/ })).toBeVisible();
  const today = page.getByRole('img', { name: /: 4M tokens$/ });
  await today.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('img', { name: /: 0 tokens$/ }).nth(5)).toBeFocused();
  await expect(page.getByRole('tooltip', { name: /: 0 tokens$/ })).toBeVisible();
  await page.keyboard.press('End');
  await expect(today).toBeFocused();
  const table = page.getByRole('table');
  await expect(table.getByRole('link')).toHaveText([
    'night-agent-tasks',
    'release-notes',
    'disk-cleanup',
  ]);
  await expect(table.getByRole('row', { name: /night-agent-tasks/ })).toContainText(
    'night-agent-tasks3M75%21',
  );
  await expect(table.getByRole('row', { name: /disk-cleanup/ })).toContainText('disk-cleanup--10');

  await table.getByRole('link', { name: 'release-notes' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('release-notes');
});

test('keeps the period in the URL', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(20 * DAY_MINUTES) });
  await page.goto('/insights');
  await expect(
    page.getByText('No runs in the last 7 days. Run a routine with Run now to see it here.'),
  ).toBeVisible();

  await page.getByRole('tab', { name: '30 days' }).click();

  await expect(page).toHaveURL(/\/insights\?days=30$/);
  await expect(page.getByRole('row', { name: /triage-sentry/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('tab', { name: '30 days' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('main').locator('dl').first()).toContainText(
    'Runs1None in prior 30 days',
  );
  expect((await page.request.get('/api/insights?days=14')).status()).toBe(400);
});

test('keeps the scroll when the period changes, as the same page with other numbers', async ({
  page,
  kombinat,
  time,
}) => {
  for (let index = 0; index < 20; index += 1) {
    kombinat.addRoutine({ name: `check-${index}` });
    kombinat.addRun({ routine: `check-${index}`, startedAt: time.minutesAgo(60 + index) });
    kombinat.addRun({ routine: `check-${index}`, startedAt: time.minutesAgo(20 * DAY_MINUTES) });
  }
  await page.goto('/insights');
  await expect(page.getByRole('row', { name: /check-19/ })).toBeVisible();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  const scrollY = await page.evaluate(() => window.scrollY);
  const scrolls = page.evaluate(
    () =>
      new Promise<number[]>(resolve => {
        const seen = [window.scrollY];
        const start = performance.now();
        const sample = () => {
          if (seen.at(-1) !== window.scrollY) seen.push(window.scrollY);
          if (performance.now() - start > 1500) resolve(seen);
          else requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
  );
  const tab = await page.getByRole('tab', { name: '30 days' }).boundingBox();
  await page.mouse.click((tab?.x ?? 0) + 8, (tab?.y ?? 0) + 8);

  await expect(page.getByRole('main').locator('dl').first()).toContainText('Runs40');
  expect(await scrolls).toEqual([scrollY]);
});

test('leaves out the change when the runs before the period are deleted', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(30), tokens: tokens(1) });
  await page.request.put('/api/settings', { data: { runRetentionDays: 30 } });
  await page.goto('/insights');
  const stats = page.getByRole('main').locator('dl').first();
  await expect(stats).toContainText('Runs1None in prior 7 days');

  await page.getByRole('tab', { name: '30 days' }).click();

  await expect(stats).toContainText('Tokens1MRuns kept for 1 month');
  await expect(stats).toContainText('Runs1Runs kept for 1 month');
  await expect(stats).toContainText('Average run time5m 0sRuns kept for 1 month');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('opens Insights from the nav', async ({ page }) => {
    await page.goto('/');

    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Insights' })
      .tap();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Insights');
    await expect(
      page.getByText('No runs in the last 7 days. Run a routine with Run now to see it here.'),
    ).toBeVisible();
  });
});

test('charts the numbers that the runs of a routine reported, and each run lists its own', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks', metrics: 'pullRequests, issuesFiled' });
  kombinat.addRoutine({ name: 'release-notes' });
  const latest = kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(5),
    metrics: { pullRequests: 2, issuesFiled: 0 },
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(DAY_MINUTES),
    metrics: { pullRequests: 1 },
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(8 * DAY_MINUTES),
    metrics: { pullRequests: 2 },
  });
  kombinat.addRun({ routine: 'release-notes', startedAt: time.minutesAgo(3) });
  const metricCard = (name: string) =>
    page
      .locator('[data-slot="card"]')
      .filter({ has: page.getByRole('heading', { name, level: 3 }) });

  await page.goto('/insights');
  await expect(metricCard('Pull requests')).toMatchAriaSnapshot(`
    - heading "Pull requests" [level=3]
    - link "night-agent-tasks"
    - text: 3 +50% vs prior 7 days
  `);
  await expect(metricCard('Issues filed')).toContainText('None in prior 7 days');

  await page.goto(`/runs/night-agent-tasks/${latest.id}`);
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - heading "Metrics" [level=2]
    - term: Pull requests
    - definition: "2"
    - term: Issues filed
    - definition: "0"
  `);

  await page.goto('/routines/night-agent-tasks');
  await expect(metricCard('Pull requests')).toContainText('3+50% vs prior 7 days');
  await expect(metricCard('Issues filed')).toContainText('0None in prior 7 days');
});

test('shows the numbers at once when opened again after a load that failed', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(5),
    tokens: tokens(2),
  });
  await page.route('**/api/events', route => route.abort());
  await page.route('**/api/insights**', route =>
    route.fulfill({ status: 500, json: { error: 'The insights broke' } }),
  );
  await page.goto('/insights');
  const error = page.getByText('The insights broke');
  await expect(error).toBeVisible();
  const dock = page.getByRole('navigation', { name: 'Main' });
  await dock.getByRole('link', { name: 'Routines' }).click();
  await expect(page.getByRole('heading', { name: 'Routines', level: 1 })).toBeVisible();
  await page.unroute('**/api/insights**');

  await dock.getByRole('link', { name: 'Insights' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Insights');
  await expect(error).toBeHidden({ timeout: 3000 });
  await expect(page.getByRole('main').getByText('night-agent-tasks').first()).toBeVisible();
});

test('moves the tip of a day bar to the next bar without a gap or a second tip', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRun({ routine: 'night-agent-tasks', startedAt: time.minutesAgo(5) });
  kombinat.addRun({ routine: 'night-agent-tasks', startedAt: time.minutesAgo(DAY_MINUTES) });
  await page.goto('/insights');
  const bars = page.getByRole('list', { name: 'Runs per day' }).getByRole('img');
  await expect(bars).toHaveCount(7);
  const first = await bars.nth(5).boundingBox();
  const second = await bars.nth(6).boundingBox();
  if (first === null || second === null) throw new Error('The bars are not on screen');
  const y = first.y + first.height / 2;
  const readTips = () =>
    page.evaluate(
      () =>
        new Promise<string>(resolve =>
          requestAnimationFrame(() =>
            resolve(
              Array.from(document.querySelectorAll('[data-slot="tooltip-content"]'), tip =>
                tip.getAttribute('data-state'),
              ).join(),
            ),
          ),
        ),
    );

  await page.mouse.move(first.x + first.width / 2, y);
  await expect(page.getByRole('tooltip')).toHaveCount(1);
  const tips = [];
  for (let x = first.x + first.width / 2; x <= second.x + second.width / 2; x += 2) {
    await page.mouse.move(x, y);
    tips.push(await readTips());
  }
  expect(tips.filter(tip => !/^[a-z]+-open$/.test(tip))).toEqual([]);
});
