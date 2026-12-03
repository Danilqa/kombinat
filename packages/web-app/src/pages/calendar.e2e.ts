import { expect, test } from 'e2e/web-app';

const DAY_MS = 86_400_000;

test("shows this week's runs and opens one", async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'morning-digest' });
  const run = kombinat.addRun({
    routine: 'morning-digest',
    startedAt: time.todayAt(6),
    endedAt: time.todayAt(6, 20),
  });

  await page.goto('/calendar');

  await page.getByRole('link', { name: /^morning-digest, .*, 06:00–06:20, succeeded$/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(run.id);
});

test('plans the next runs and highlights overlaps', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'daily-check', schedule: '0 9 * * *' });
  kombinat.addRoutine({ name: 'weekly-report', schedule: '0 9 * * 1' });
  await page.goto('/calendar');

  await page.getByRole('button', { name: 'Next week' }).click();

  const dailyChecks = page.getByRole('link', { name: /^daily-check, .*, 09:00–09:20, planned/ });
  await expect(dailyChecks).toHaveCount(7);
  await page.getByRole('button', { name: 'Calendar options' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Highlight overlaps 1 this week' }).click();
  await expect(
    page.getByRole('link', { name: /^weekly-report, .*Overlaps with daily-check$/ }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Calendar options' }).click();
  await expect(page.getByRole('menuitemcheckbox', { name: /Highlight overlaps/ })).toBeChecked();
});

test('forecasts the weekly limit on click and remembers it open', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'hourly-triage', schedule: '0 * * * *' });
  kombinat.addRun({
    routine: 'hourly-triage',
    startedAt: time.minutesAgo(600),
    endedAt: time.minutesAgo(590),
    status: 'succeeded',
    costUsd: 10,
  });
  kombinat.addRun({
    routine: 'hourly-triage',
    startedAt: time.minutesAgo(300),
    endedAt: time.minutesAgo(290),
    status: 'succeeded',
    costUsd: 10,
  });
  // $20 used 60% of the week, so each $10 run adds 30% and the second one runs out.
  kombinat.addPlanUsage(null, {
    updatedAt: time.minutesAgo(1),
    session: null,
    week: { usedRatio: 0.6, resetsAt: time.minutesAgo(-48 * 60) },
  });
  await page.goto('/calendar');

  const toggle = page.getByRole('button', { name: 'Plan forecast' });
  const forecast = page.getByRole('region', { name: 'Plan forecast' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(forecast).toBeHidden();
  await toggle.click();
  await expect(forecast).toContainText('Used now60%of the weekly limit');
  await expect(forecast).toContainText('Runs out');
  await expect(forecast).toContainText(/\d+ planned runs would wait for the reset/);
  await page.reload();
  await expect(forecast).toBeVisible();
  await forecast.getByRole('link', { name: 'hourly-triage' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('hourly-triage');
});

test('waits for the first Claude run of the week to forecast', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'hourly-triage', schedule: '0 * * * *' });
  kombinat.addPlanUsage(null, {
    updatedAt: time.minutesAgo(1),
    session: null,
    week: { usedRatio: 0.4, resetsAt: time.minutesAgo(-48 * 60) },
  });
  await page.goto('/calendar');

  await page.getByRole('button', { name: 'Plan forecast' }).click();
  const forecast = page.getByRole('region', { name: 'Plan forecast' });
  await expect(forecast).toContainText('Used now40%of the weekly limit');
  await expect(forecast).toContainText(
    'No Claude runs this week to forecast from yet. It starts after the next one.',
  );
});

test('leaves the plan forecast out without a weekly limit', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'hourly-triage', schedule: '0 * * * *' });
  kombinat.addPlanUsage(null, {
    updatedAt: time.minutesAgo(1),
    session: { usedRatio: 0.4, resetsAt: time.minutesAgo(-120) },
    week: null,
  });
  await page.goto('/calendar');

  await expect(page.getByRole('button', { name: /plan usage/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Plan forecast' })).toBeHidden();
});

test('switches weeks with the keyboard', async ({ page }) => {
  await page.goto('/calendar');
  const weekRange = page.getByRole('heading', { level: 2 });
  const thisWeek = await weekRange.innerText();

  await page.keyboard.press('j');
  await expect(weekRange).not.toHaveText(thisWeek);
  await page.keyboard.press('k');
  await expect(weekRange).toHaveText(thisWeek);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('shows one day at a time', async ({ page, kombinat, time }) => {
    const today = new Date(time.todayAt(6));
    const otherDay = new Date(today.getTime() + (today.getUTCDay() === 1 ? DAY_MS : -DAY_MS));
    kombinat.addRoutine({ name: 'morning-digest' });
    kombinat.addRoutine({ name: 'weekly-cleanup' });
    kombinat.addRun({ routine: 'morning-digest', startedAt: today.toISOString() });
    kombinat.addRun({ routine: 'weekly-cleanup', startedAt: otherDay.toISOString() });
    await page.goto('/calendar');

    const todayRun = page.getByRole('link', { name: /^morning-digest/ });
    const otherDayRun = page.getByRole('link', { name: /^weekly-cleanup/ });
    await expect(todayRun).toBeVisible();
    await expect(otherDayRun).toBeHidden();
    await page.getByRole('button', { name: time.formatDay(otherDay), exact: true }).tap();
    await expect(otherDayRun).toBeVisible();
    await expect(todayRun).toBeHidden();
  });

  test('swipes to the next day', async ({ page, kombinat, time }) => {
    const tomorrow = new Date(new Date(time.todayAt(12)).getTime() + DAY_MS);
    kombinat.addRoutine({ name: 'morning-digest' });
    kombinat.addRun({ routine: 'morning-digest', startedAt: time.todayAt(1) });
    await page.goto('/calendar');

    await page.getByRole('link', { name: /^morning-digest/ }).hover();
    await page.mouse.wheel(300, 0);

    await expect(
      page.getByRole('button', { name: time.formatDay(tomorrow), exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
