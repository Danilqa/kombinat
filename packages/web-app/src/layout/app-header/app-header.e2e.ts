import { expect, test } from 'e2e/web-app';

test('warns when the scheduler stops ticking', async ({ page, kombinat }) => {
  kombinat.stallScheduler();
  await page.goto('/');

  const status = page.getByRole('button', { name: /daemon status/ });
  await expect(status).toHaveText(/Scheduler stalled/);
  await status.click();
  await expect(page.getByRole('dialog')).toContainText('Scheduler has not ticked recently');
});

test('shows when the daemon is offline', async ({ page }) => {
  await page.route('**/api/status', route => route.abort());
  await page.goto('/');

  const status = page.getByRole('button', { name: /daemon status/ });
  await expect(status).toHaveText(/Offline/);
  await status.click();
  await expect(page.getByRole('dialog')).toContainText('Daemon is unreachable');
});

test('shows the free disk space and the cpu load of the machine', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /daemon status/ }).click();
  const details = page.getByRole('dialog');
  await expect(details).toContainText(/Disk[\d.,]+ [kMGT]B free of [\d.,]+ [kMGT]B/);
  await expect(details).toContainText(/CPU load(\d+%|-)/);
});

test('counts the runs past the limit that Run now and replies started', async ({
  page,
  kombinat,
}) => {
  for (const name of ['triage-issues', 'review-prs', 'write-docs', 'sweep-logs']) {
    kombinat.addRoutine({ name });
    kombinat.addRun({
      routine: name,
      status: 'running',
      endedAt: null,
      exitCode: null,
      pid: process.pid,
    });
  }
  await page.goto('/');

  const status = page.getByRole('button', { name: /daemon status/ });
  await expect(status).toHaveAccessibleName(/^4 running ?, daemon status$/);
  await status.click();
  await expect(page.getByRole('dialog')).toContainText('Running4, over the limit of 3');
});

test('keeps the controls of the header still when the runs pass the limit', async ({
  page,
  kombinat,
}) => {
  const addRunning = (name: string) => {
    kombinat.addRoutine({ name });
    kombinat.addRun({
      routine: name,
      status: 'running',
      endedAt: null,
      exitCode: null,
      pid: process.pid,
    });
  };
  for (const name of ['triage-issues', 'review-prs', 'write-docs']) addRunning(name);
  await page.goto('/');
  const status = page.getByRole('button', { name: /daemon status/ });
  await expect(status).toHaveAccessibleName(/^3 of 3 running ?, daemon status$/);
  const inbox = page.getByRole('banner').getByRole('button', { name: /Inbox/ });
  const idle = await inbox.boundingBox();

  addRunning('sweep-logs');

  await expect(status).toHaveAccessibleName(/^4 running ?, daemon status$/);
  expect(await inbox.boundingBox()).toEqual(idle);
});

test('shows how much of the Claude plan is left once a run reports it', async ({
  page,
  kombinat,
}) => {
  test.slow();
  kombinat.addRoutine({ name: 'triage-issues' });
  await page.goto('/');
  const status = page.getByRole('button', { name: /daemon status/ });
  await expect(status).toHaveAccessibleName(/0 of 3 running ?, daemon status/);
  const plan = page.getByRole('button', { name: /plan usage/ });
  await expect(plan).toBeHidden();

  await page.getByRole('button', { name: 'Run now triage-issues' }).click();

  await expect(plan).toHaveText(/^Claude 80% left, plan usage$/, { timeout: 25_000 });
  await expect(status).toHaveAccessibleName(/^\d of 3 running ?, daemon status$/);
  await plan.click();
  const details = page.getByRole('dialog');
  await expect(details).toContainText('Claude plan');
  await expect(details).toContainText(/5-hour limit88% left · resets in 2 hr\./);
  await expect(details).toContainText(/Weekly limit80% left · resets in 3 days/);
});

test('shows the plan left of each account by name, and its limits in the popover', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-issues' });
  kombinat.addRoutine({ name: 'water-plants', account: 'personal' });
  kombinat.addRoutine({ name: 'plan-trips', account: 'personal' });
  const usage = (usedRatio: number) => ({
    updatedAt: time.minutesAgo(5),
    session: { usedRatio, resetsAt: time.minutesAgo(-120) },
    week: null,
  });
  kombinat.addPlanUsage(null, usage(0.93));
  kombinat.addPlanUsage('personal', usage(0.22));
  await page.goto('/');

  const plan = page.getByRole('button', { name: /plan usage/ });
  await expect(plan).toHaveText(/^primary 7% · personal 78% left, plan usage$/);
  await plan.click();
  const details = page.getByRole('dialog');
  await expect(details).toContainText('primary · 1 routine');
  await expect(details).toContainText('personal · 2 routines');
  await expect(details).toContainText(/5-hour limit78% left/);
  await expect(details).not.toContainText('kombinat login <name>');
  await expect(page.getByRole('tooltip')).toBeHidden();
  await details.getByRole('button', { name: 'Run on another account' }).hover();
  await expect(page.getByRole('tooltip')).toContainText('kombinat login <name>');
});

test('opens the plan usage from the keyboard and closes it with one Escape', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'water-plants', account: 'personal' });
  const usage = {
    updatedAt: time.minutesAgo(5),
    session: { usedRatio: 0.22, resetsAt: time.minutesAgo(-120) },
    week: null,
  };
  kombinat.addPlanUsage(null, usage);
  kombinat.addPlanUsage('personal', usage);
  await page.goto('/');
  const plan = page.getByRole('button', { name: /plan usage/ });
  await plan.focus();

  await page.keyboard.press('Enter');

  const details = page.getByRole('dialog');
  await expect(details).toBeFocused();
  await expect(page.getByRole('tooltip')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
  await expect(plan).toBeFocused();
});

test('shows the Claude plan in the daemon status on phones', async ({ page, kombinat }) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  kombinat.addRoutine({ name: 'triage-issues' });
  await page.goto('/');

  await page.getByRole('button', { name: 'Run now triage-issues' }).click();
  await page.getByRole('button', { name: /daemon status/ }).click();

  await expect(page.getByRole('dialog')).toContainText(/Weekly limit80% left/, { timeout: 25_000 });
  await expect(page.getByRole('button', { name: /plan usage/ })).toBeHidden();
  await page.getByRole('button', { name: 'Run on another account' }).dispatchEvent('click');
  await expect(page.getByRole('tooltip')).toContainText('kombinat login <name>');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('shows the inbox, the daemon status and the plan usage together once the status loads', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-issues' });
  kombinat.addPlanUsage(null, {
    updatedAt: time.minutesAgo(5),
    session: { usedRatio: 0.4, resetsAt: time.minutesAgo(-120) },
    week: null,
  });
  let answerStatus = () => {};
  const statusAnswered = new Promise<void>(resolve => {
    answerStatus = resolve;
  });
  await page.route('**/api/status', async route => {
    await statusAnswered;
    await route.continue();
  });
  await page.goto('/flows');
  const banner = page.getByRole('banner');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flows');
  await expect(banner.getByRole('button', { name: /Inbox/ })).toBeHidden();

  answerStatus();

  await expect(banner.getByRole('button', { name: /plan usage/ })).toBeVisible();
  await expect(banner.getByRole('button', { name: /Inbox/ })).toBeVisible();
});

test('shows the inbox while the status does not answer', async ({ page }) => {
  await page.route('**/api/status', () => undefined);
  await page.goto('/flows');

  await expect(page.getByRole('banner').getByRole('button', { name: /Inbox/ })).toBeVisible();
});

// Headless Chromium hides its scrollbars, and a Mac draws them over the page.
test('keeps the header and the title in place between a long page and a short one, with scrollbars that take room', async ({
  playwright,
  daemon,
}) => {
  const browser = await playwright.chromium.launch({
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar'],
  });
  const page = await browser.newPage({ baseURL: daemon.url });
  await page.goto('/calendar');
  const brand = page.getByRole('banner').getByRole('link', { name: 'Kombinat' });
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Calendar');
  const scrollbarWidth = await page.evaluate(
    () => window.innerWidth - document.documentElement.clientWidth,
  );
  expect(scrollbarWidth).toBeGreaterThan(0);
  const brandBox = await brand.boundingBox();
  const titleBox = await title.boundingBox();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Flows' }).click();

  await expect(title).toHaveText('Flows');
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
  ).toBe(true);
  expect((await brand.boundingBox())?.x).toBe(brandBox?.x);
  expect((await title.boundingBox())?.x).toBe(titleBox?.x);
  await browser.close();
});
