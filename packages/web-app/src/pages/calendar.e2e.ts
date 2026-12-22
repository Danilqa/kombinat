import { expect, recordMoves, test } from 'e2e/web-app';

const DAY_MS = 86_400_000;

test("shows this week's runs and opens one", async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'morning-digest' });
  const run = kombinat.addRun({
    routine: 'morning-digest',
    startedAt: time.todayAt(6),
    endedAt: time.todayAt(6, 20),
  });

  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Calendar', exact: true })
    .click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calendar');
  await page
    .getByRole('link', { name: /^morning-digest, .*, 06:00–06:20, succeeded, 20 min$/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(run.id);
});

test('plans the next runs and highlights overlaps', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'daily-check', schedule: '0 9 * * *' });
  kombinat.addRoutine({ name: 'weekly-report', schedule: '0 9 * * 1' });
  await page.goto('/calendar');
  await page.getByRole('button', { name: 'Week', exact: true }).click();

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

test('opens the plan forecast with its numbers, never a loading state', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'hourly-triage', schedule: '0 * * * *' });
  kombinat.addRun({
    routine: 'hourly-triage',
    startedAt: time.minutesAgo(300),
    endedAt: time.minutesAgo(290),
    status: 'succeeded',
    costUsd: 10,
  });
  kombinat.addPlanUsage(null, {
    updatedAt: time.minutesAgo(1),
    session: null,
    week: { usedRatio: 0.6, resetsAt: time.minutesAgo(-48 * 60) },
  });
  const forecastLoaded = page.waitForResponse('**/api/calendar/forecast');
  await page.goto('/calendar');
  await forecastLoaded;

  await page.getByRole('button', { name: 'Plan forecast' }).click();

  const forecast = page.getByRole('region', { name: 'Plan forecast' });
  expect(await forecast.textContent()).toContain('Used now60%of the weekly limit');
});

test('folds the plan forecast open, so the week below glides', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'hourly-triage', schedule: '0 * * * *' });
  kombinat.addRun({
    routine: 'hourly-triage',
    startedAt: time.minutesAgo(300),
    endedAt: time.minutesAgo(290),
    status: 'succeeded',
    costUsd: 10,
  });
  kombinat.addPlanUsage(null, {
    updatedAt: time.minutesAgo(1),
    session: null,
    week: { usedRatio: 0.6, resetsAt: time.minutesAgo(-48 * 60) },
  });
  const forecastLoaded = page.waitForResponse('**/api/calendar/forecast');
  await page.goto('/calendar');
  await forecastLoaded;
  const moves = recordMoves(page.locator('footer'));

  await page.getByRole('button', { name: 'Plan forecast' }).click();

  const [footer] = await moves;
  expect(footer?.length).toBeGreaterThan(2);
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
  await page.getByRole('button', { name: 'Week', exact: true }).click();
  const weekRange = page.getByRole('heading', { level: 2 });
  const thisWeek = await weekRange.innerText();

  await page.keyboard.press('j');
  await expect(weekRange).not.toHaveText(thisWeek);
  await page.keyboard.press('k');
  await expect(weekRange).toHaveText(thisWeek);
});

test('moves a week for each click of an arrow, however quick the clicks', async ({
  page,
  time,
}) => {
  const today = new Date(time.todayAt(12));
  const monday = today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS;
  const formatWeek = (weeks: number) =>
    [0, 6]
      .map(day => new Date(monday + (weeks * 7 + day) * DAY_MS))
      .map(
        date =>
          `${date.getUTCDate()} ${date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })}`,
      )
      .join(' – ');
  await page.goto('/calendar');
  await page.getByRole('button', { name: 'Week', exact: true }).click();
  const weekRange = page.getByRole('heading', { level: 2 });
  await expect(weekRange).toHaveText(formatWeek(0));

  await page.getByRole('button', { name: 'Next week' }).click();
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(weekRange).toHaveText(formatWeek(2));
  await page.getByRole('button', { name: 'Previous week' }).click();
  await page.getByRole('button', { name: 'Previous week' }).click();
  await page.getByRole('button', { name: 'Previous week' }).click();

  await expect(weekRange).toHaveText(formatWeek(-1));
});

test('opens on one day across the grid and remembers the Week view', async ({
  page,
  kombinat,
  time,
}) => {
  const routines = [
    'inbox-triage',
    'pr-review',
    'news-scan',
    'lint-sweep',
    'cost-report',
    'dep-updates',
    'backup-check',
    'issue-sorter',
  ];
  for (const routine of routines) {
    kombinat.addRoutine({ name: routine });
    kombinat.addRun({ routine, startedAt: time.todayAt(9), endedAt: time.todayAt(9, 30) });
  }
  const today = new Date(time.todayAt(12));
  const tomorrow = new Date(today.getTime() + DAY_MS);
  await page.goto('/calendar');
  const heading = page.getByRole('heading', { level: 2 });
  const dayView = page.getByRole('button', { name: 'Day', exact: true });
  const weekView = page.getByRole('button', { name: 'Week', exact: true });

  await expect(dayView).toHaveAttribute('aria-pressed', 'true');
  await expect(heading).toHaveText(new RegExp(`^${time.formatDay(today)} `));
  for (const routine of routines) {
    const name = page
      .getByRole('link', { name: new RegExp(`^${routine}, .*, 09:00–09:30, succeeded, 30 min$`) })
      .getByText(routine, { exact: true });
    await expect(name).toBeVisible();
  }

  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(heading).toHaveText(new RegExp(`^${time.formatDay(tomorrow)} `));
  await expect(page.getByRole('link', { name: /^inbox-triage/ })).toBeHidden();
  await page.getByRole('button', { name: 'Today' }).click();
  await expect(heading).toHaveText(new RegExp(`^${time.formatDay(today)} `));

  await page.reload();
  await expect(dayView).toHaveAttribute('aria-pressed', 'true');
  await expect(heading).toHaveText(new RegExp(`^${time.formatDay(today)} `));
  await page.keyboard.press('w');
  await expect(weekView).toHaveAttribute('aria-pressed', 'true');
  await expect(heading).toHaveText(/ – /);
  await page.reload();
  await expect(weekView).toHaveAttribute('aria-pressed', 'true');
});

test('steps a day at a time into the next week', async ({ page, kombinat, time }) => {
  const today = new Date(time.todayAt(12));
  const daysToMonday = 7 - ((today.getUTCDay() + 6) % 7);
  kombinat.addRoutine({ name: 'weekly-planning', schedule: '0 9 * * 1' });
  await page.goto('/calendar');
  const heading = page.getByRole('heading', { level: 2 });

  await expect(heading).toHaveText(new RegExp(`^${time.formatDay(today)} `));
  for (let day = 1; day <= daysToMonday; day++) {
    await page.keyboard.press('j');
    await expect(heading).toHaveText(
      new RegExp(`^${time.formatDay(new Date(today.getTime() + day * DAY_MS))} `),
    );
  }

  await expect(
    page.getByRole('link', { name: /^weekly-planning, .*, 09:00–09:20, planned/ }),
  ).toBeVisible();
});

test('keeps a run that starts a minute before the hour wholly above that hour', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'late-check' });
  kombinat.addRun({
    routine: 'late-check',
    startedAt: time.todayAt(9, 59),
    endedAt: time.todayAt(10, 20),
  });
  await page.goto('/calendar');

  const block = page.getByRole('link', { name: /^late-check, / });
  const title = block.locator('span').first();
  const tenOClock = page
    .locator('div:not([inert]) > [data-slot="cascade"]')
    .getByText('10:00', { exact: true });
  const titleBox = await title.boundingBox();
  const hourBox = await tenOClock.boundingBox();
  expect(titleBox && hourBox).toBeTruthy();
  if (!titleBox || !hourBox) return;
  expect(titleBox.y + titleBox.height).toBeLessThanOrEqual(hourBox.y + hourBox.height / 2 + 0.5);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('ends the card under the last hour of a day shorter than the days around it', async ({
    page,
    kombinat,
    time,
  }) => {
    const tomorrow = new Date(new Date(time.todayAt(9)).getTime() + DAY_MS).toISOString();
    for (let index = 0; index < 20; index++) {
      const routine = `stack-${index}`;
      kombinat.addRoutine({ name: routine });
      kombinat.addRun({ routine, startedAt: tomorrow });
    }
    await page.goto('/calendar');

    const shownDay = page.locator('div:not([inert]) > [data-slot="cascade"]');
    const legend = page.getByText('Planned, no past runs', { exact: true });
    const dayBox = await shownDay.boundingBox();
    const legendBox = await legend.boundingBox();
    expect(dayBox && legendBox).toBeTruthy();
    if (!dayBox || !legendBox) return;
    expect(legendBox.y - (dayBox.y + dayBox.height)).toBeLessThan(40);
  });

  test('shows every name of a busy hour whole, each run a step in from the runs still going', async ({
    page,
    kombinat,
    time,
  }) => {
    const runs = [
      ['release-notes-and-dependency-audit-digest', 0, 40],
      ['inbox-triage', 5, 30],
      ['pr-review', 10, 25],
      ['news-scan', 12, 20],
      ['lint-sweep', 15, 15],
      ['cost-report', 18, 12],
      ['dep-updates', 22, 10],
    ] as const;
    for (const [routine, minute, length] of runs) {
      kombinat.addRoutine({ name: routine });
      kombinat.addRun({
        routine,
        startedAt: time.todayAt(9, minute),
        endedAt: time.todayAt(9, minute + length),
      });
    }
    await page.goto('/calendar');

    let left = -1;
    let bottom = -1;
    for (const [routine] of runs) {
      const block = page.getByRole('link', { name: new RegExp(`^${routine}, `) });
      const name = block.getByText(routine, { exact: true });
      await expect(name).toBeVisible();
      const blockBox = await block.boundingBox();
      const nameBox = await name.boundingBox();
      expect(blockBox && nameBox).toBeTruthy();
      if (!blockBox || !nameBox) return;
      expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(blockBox.x + blockBox.width);
      expect(blockBox.x).toBeGreaterThan(left);
      expect(blockBox.y).toBeGreaterThanOrEqual(bottom);
      expect(blockBox.width).toBeGreaterThan(200);
      left = blockBox.x;
      bottom = nameBox.y + nameBox.height;
    }
  });

  test('stacks runs of the same minute as title strips, one under the other', async ({
    page,
    kombinat,
    time,
  }) => {
    for (const routine of ['morning-digest', 'weekly-cleanup']) {
      kombinat.addRoutine({ name: routine });
      kombinat.addRun({ routine, startedAt: time.todayAt(7), endedAt: time.todayAt(7, 30) });
    }
    await page.goto('/calendar');

    const first = await page.getByRole('link', { name: /^morning-digest, / }).boundingBox();
    const second = await page.getByRole('link', { name: /^weekly-cleanup, / }).boundingBox();
    expect(first && second).toBeTruthy();
    if (!first || !second) return;
    expect(second.y - first.y).toBeGreaterThanOrEqual(44);
    expect(second.x).toBeGreaterThan(first.x);
  });

  test('shows one day at a time', async ({ page, kombinat, time }) => {
    const today = new Date(time.todayAt(6));
    const otherDay = new Date(today.getTime() + (today.getUTCDay() === 1 ? DAY_MS : -DAY_MS));
    kombinat.addRoutine({ name: 'morning-digest' });
    kombinat.addRoutine({ name: 'weekly-cleanup' });
    kombinat.addRun({ routine: 'morning-digest', startedAt: today.toISOString() });
    kombinat.addRun({ routine: 'weekly-cleanup', startedAt: otherDay.toISOString() });
    await page.goto('/calendar');

    await expect(page.getByRole('group', { name: 'Calendar view' })).toBeHidden();
    const todayRun = page.getByRole('link', { name: /^morning-digest/ });
    const otherDayRun = page.getByRole('link', { name: /^weekly-cleanup/ });
    await expect(todayRun).toBeVisible();
    await expect(otherDayRun).toBeHidden();
    await page.getByRole('button', { name: time.formatDay(otherDay), exact: true }).tap();
    await expect(otherDayRun).toBeVisible();
    await expect(todayRun).toBeHidden();
  });

  test('keeps the dock above the calendar while the forecast pushes it down', async ({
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
    kombinat.addPlanUsage(null, {
      updatedAt: time.minutesAgo(1),
      session: null,
      week: { usedRatio: 0.6, resetsAt: time.minutesAgo(-48 * 60) },
    });
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto('/calendar');
    await page.getByRole('button', { name: 'Plan forecast' }).tap();
    await expect(page.getByRole('region', { name: 'Plan forecast' })).toContainText('Used now');
    const week = page.getByRole('heading', { level: 2, name: / – / });
    let weekY = -1;
    await expect
      .poll(async () => {
        const y = (await week.boundingBox())?.y ?? 0;
        const isStill = y === weekY;
        weekY = y;
        return isStill;
      })
      .toBe(true);

    const insights = page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Insights' });
    const distance = weekY - ((await insights.boundingBox())?.y ?? 0);
    expect(distance).toBeGreaterThan(0);
    await page.evaluate(by => window.scrollBy(0, by), distance);
    await insights.tap({ timeout: 5000 });

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Insights');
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
