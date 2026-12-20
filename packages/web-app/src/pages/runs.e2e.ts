import { expect, pressCentre, recordMoves, stopRecording, test, type Page } from 'e2e/web-app';

// The places of the controls in the page header's row while filters are picked and cleared. A
// phone scrolls the row sideways to the last clear, as a swipe would, between two recordings.
async function pickAndClearFilters(page: Page) {
  const header = page.locator('.sticky', { has: page.getByRole('heading', { level: 1 }) });
  const record = () =>
    recordMoves(header.locator('button:not([aria-label^="Clear the"]), a'), {
      edges: ['left', 'right'],
      isUntilStopped: true,
    });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const picking = record();
  await pressCentre(page, 'button', 'Routine');
  await pressCentre(page, 'menuitemradio', 'post-release-monitoring');
  await expect(button('Routine: post-release-monitoring')).toBeVisible();
  await pressCentre(page, 'button', 'Status');
  await pressCentre(page, 'menuitemradio', 'Succeeded');
  await expect(button('Status: Succeeded')).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await pressCentre(page, 'button', 'Clear the routine filter');
  await expect(button('Routine')).toBeVisible();
  await stopRecording(page);
  const picked = await picking;
  await button('Clear the status filter').evaluate(clear =>
    clear.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }),
  );
  const clearing = record();
  await pressCentre(page, 'button', 'Clear the status filter');
  await expect(button('Status')).toBeVisible();
  await expect(page).toHaveURL(/\/runs$/);
  await stopRecording(page);
  return [...picked, ...(await clearing)];
}

test('lists the latest runs of all routines and opens one', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const older = kombinat.addRun({
    routine: 'triage-sentry',
    status: 'failed',
    startedAt: time.minutesAgo(120),
  });
  const newer = kombinat.addRun({
    routine: 'fix-e2e-tests',
    trigger: 'manual',
    startedAt: time.minutesAgo(30),
  });
  await page.goto('/');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Runs' }).click();

  await expect(page.getByRole('table')).toMatchAriaSnapshot(`
    - rowgroup:
      - row /^fix-e2e-tests Succeeded ${newer.id} Manual/
      - row /^triage-sentry Failed ${older.id} Scheduled/
  `);
  await page
    .getByRole('row', { name: /^triage-sentry/ })
    .getByText('Failed')
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(older.id);
  await page
    .getByRole('navigation', { name: 'Breadcrumb' })
    .getByRole('link', { name: 'triage-sentry' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('triage-sentry');
});

test('shows the runs of one routine, picked from the routine filter', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const triage = kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(120) });
  kombinat.addRun({ routine: 'fix-e2e-tests', startedAt: time.minutesAgo(30) });
  await page.goto('/runs');

  await page.getByRole('button', { name: 'Routine', exact: true }).click();
  await page.getByRole('menuitemradio', { name: 'triage-sentry' }).click();

  await expect(page).toHaveURL(/\?routine=triage-sentry$/);
  await expect(page.getByRole('columnheader', { name: 'Routine' })).toBeVisible();
  await expect(page.getByRole('row', { name: triage.id })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Routine: triage-sentry' }).click();
  await page.getByRole('menuitemradio', { name: 'All routines' }).click();
  await expect(page).toHaveURL(/\/runs$/);
  await expect(page.getByRole('row', { name: /^fix-e2e-tests/ })).toBeVisible();
});

test('keeps the page still when a filter changes the runs below', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  for (let index = 0; index < 40; index += 1) {
    kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(60 + index) });
  }
  const fix = kombinat.addRun({ routine: 'fix-e2e-tests', startedAt: time.minutesAgo(30) });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/runs');
  await expect(page.getByRole('row', { name: fix.id })).toBeVisible();
  await page.mouse.wheel(0, 1200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const title = page.getByRole('heading', { level: 1 });
  const titleBox = await title.boundingBox();
  const columnLefts = () =>
    page
      .getByRole('columnheader')
      .evaluateAll(heads => heads.map(head => head.getBoundingClientRect().left));
  const lefts = await columnLefts();
  const trigger = await page.getByRole('button', { name: 'Routine', exact: true }).boundingBox();
  await page.mouse.click((trigger?.x ?? 0) + 8, (trigger?.y ?? 0) + 8);

  await page.getByRole('menuitemradio', { name: 'fix-e2e-tests' }).click();

  await expect(page.getByRole('row', { name: fix.id })).toBeInViewport();
  expect(await title.boundingBox()).toEqual(titleBox);
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(scrollY).toBeGreaterThan(0);
  expect(await columnLefts()).toEqual(lefts);
  const clear = await page.getByRole('button', { name: 'Clear the routine filter' }).boundingBox();
  await page.mouse.click((clear?.x ?? 0) + 8, (clear?.y ?? 0) + 8);
  await expect(page.getByRole('button', { name: 'Routine', exact: true })).toBeVisible();
  await expect(page.getByRole('row', { name: fix.id })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  expect(await title.boundingBox()).toEqual(titleBox);
  expect(await columnLefts()).toEqual(lefts);
});

test('puts the runs of a picked filter under the headers without the page pulling back', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  for (let index = 0; index < 150; index += 1) {
    kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(60 + index * 2) });
    if (index % 2 === 0)
      kombinat.addRun({ routine: 'fix-e2e-tests', startedAt: time.minutesAgo(61 + index * 2) });
  }
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/runs');
  await expect(page.getByRole('row').nth(1)).toBeVisible();
  await page.mouse.move(756, 600);
  for (let step = 0; step < 16; step += 1) await page.mouse.wheel(0, 30);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(480);
  const title = page.getByRole('heading', { level: 1 });
  await expect.poll(async () => (await title.boundingBox())?.y).toBeLessThan(200);
  await pressCentre(page, 'button', 'Routine');
  await expect(page.getByRole('menu')).toBeVisible();
  // An open menu hides the rest of the page from the accessibility tree.
  const moves = recordMoves(page.locator('h1'));

  await pressCentre(page, 'menuitemradio', /fix-e2e-tests/);

  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '76');
  const [titleMoves] = await moves;
  expect(titleMoves).toHaveLength(1);
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(scrollY).toBeGreaterThan(0);
  expect(scrollY).toBeLessThan(480);
});

test('loads only the first runs of a filter picked far down the list', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  for (let index = 0; index < 60; index += 1) {
    kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(60 + index * 2) });
    kombinat.addRun({ routine: 'fix-e2e-tests', startedAt: time.minutesAgo(61 + index * 2) });
  }
  await page.goto('/runs');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '121');
  const olderRunsLoaded = page.waitForResponse(response => response.url().includes('cursor='));
  await page.mouse.wheel(0, 1700);
  await olderRunsLoaded;
  // Only the picked routine's: a live update can refetch the pages of all routines meanwhile.
  const olderRuns: string[] = [];
  page.on('request', request => {
    const { searchParams } = new URL(request.url());
    if (searchParams.has('cursor') && searchParams.get('routine') === 'fix-e2e-tests')
      olderRuns.push(request.url());
  });
  const trigger = await page.getByRole('button', { name: 'Routine', exact: true }).boundingBox();
  await page.mouse.click((trigger?.x ?? 0) + 8, (trigger?.y ?? 0) + 8);

  await page.getByRole('menuitemradio', { name: 'fix-e2e-tests' }).click();

  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');
  await page.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  expect(olderRuns).toEqual([]);
});

test('shows the runs with one status, picked from the status filter', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  const failed = kombinat.addRun({
    routine: 'triage-sentry',
    status: 'failed',
    startedAt: time.minutesAgo(120),
  });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(30) });
  await page.goto('/runs');

  await page.getByRole('button', { name: 'Status', exact: true }).click();
  await page.getByRole('menuitemradio', { name: 'Failed' }).click();

  await expect(page).toHaveURL(/\?status=failed$/);
  await expect(page.getByRole('row', { name: failed.id })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Status: Failed' }).click();
  await page.getByRole('menuitemradio', { name: 'Timed out' }).click();
  await expect(page.getByText('No runs match these filters.')).toBeVisible();
});

test('clears the status filter with the x beside it', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRun({ routine: 'triage-sentry', status: 'failed', startedAt: time.minutesAgo(120) });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(30) });
  await page.goto('/runs?status=failed');
  await expect(page.getByRole('row')).toHaveCount(2);

  await page.getByRole('button', { name: 'Clear the status filter' }).click();

  await expect(page).toHaveURL(/\/runs$/);
  await expect(page.getByRole('row')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Status', exact: true })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Clear the status filter' })).toHaveCount(0);
});

test('keeps the page where it was when a filter menu closes', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  for (let run = 0; run < 40; run++) {
    kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(30 + run * 60) });
  }
  await page.goto('/runs');
  await expect(page.getByRole('row').nth(20)).toBeVisible();
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  const scrollY = await page.evaluate(() => window.scrollY);

  const status = await page.getByRole('button', { name: 'Status', exact: true }).boundingBox();
  await page.mouse.click((status?.x ?? 0) + 8, (status?.y ?? 0) + 8);
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Status', exact: true })).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
});

test('keeps every edge of the header row still while filters are picked and cleared', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'post-release-monitoring' });
  kombinat.addRun({ routine: 'triage-sentry', status: 'failed', startedAt: time.minutesAgo(90) });
  kombinat.addRun({ routine: 'post-release-monitoring', startedAt: time.minutesAgo(30) });
  await page.goto('/runs');
  await expect(page.getByRole('row')).toHaveCount(3);

  const places = await pickAndClearFilters(page);

  expect(places.map(list => list.length)).toEqual(places.map(() => 1));
  await expect(page.getByRole('button', { name: 'Status', exact: true })).toBeFocused();
});

test('shows how long ago a run started, with the date and time in its tooltip', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: '2026-03-04T06:05:09.000Z' });
  await page.goto('/runs');

  await page
    .getByRole('row', { name: /^triage-sentry/ })
    .locator('time')
    .hover();
  await expect(page.getByRole('tooltip')).toContainText('4 Mar 2026, 06:05');
});

const TOKENS = { input: 1000, output: 9000, cacheWrite: 90_000, cacheRead: 1_100_000 };

test('shows the tokens each run used', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRoutine({ name: 'disk-cleanup', agent: 'command', command: 'echo done' });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(60),
    numTurns: 12,
    tokens: TOKENS,
  });
  kombinat.addRun({ routine: 'disk-cleanup', startedAt: time.minutesAgo(30) });
  await page.goto('/runs');

  await expect(page.getByRole('columnheader', { name: 'Tokens' })).toBeVisible();
  await expect(page.getByRole('row', { name: /^night-agent-tasks/ })).toHaveAccessibleName(
    / 12 1\.2M$/,
  );
  await expect(page.getByRole('row', { name: /^disk-cleanup/ })).toHaveAccessibleName(/ - -$/);
});

test('keeps runs for the chosen time, and always the last run of each routine', async ({
  page,
  kombinat,
  time,
}) => {
  const tenDays = 10 * 24 * 60;
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'weekly-report' });
  const recent = kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(60) });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(tenDays) });
  const lastReport = kombinat.addRun({
    routine: 'weekly-report',
    startedAt: time.minutesAgo(tenDays + 60),
  });
  await page.goto('/runs');
  await expect(page.getByRole('row', { name: /^(triage-sentry|weekly-report)/ })).toHaveCount(3);

  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('menuitemradio', { name: 'Forever' })).toBeChecked();
  await page.getByRole('menuitemradio', { name: '1 week' }).click();

  await expect(page.getByRole('row', { name: /^(triage-sentry|weekly-report)/ })).toHaveCount(2);
  await expect(page.getByRole('table')).toMatchAriaSnapshot(`
    - rowgroup:
      - row /^triage-sentry Succeeded ${recent.id}/
      - row /^weekly-report Succeeded ${lastReport.id}/
  `);
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('menuitemradio', { name: '1 week' })).toBeChecked();
});

test('keeps the page header and the table header on top as the list scrolls', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  for (let index = 1; index <= 40; index++) {
    kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(index * 10) });
  }
  await page.goto('/runs');
  const title = page.getByRole('heading', { level: 1, name: 'Runs' });
  await expect(page.getByRole('row', { name: /^triage-sentry/ }).first()).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect(title).toBeInViewport();
  const titleBox = await title.boundingBox();
  const titleBottom = (titleBox?.y ?? 0) + (titleBox?.height ?? 0);
  const headerTops = await page
    .locator('th', { hasText: /^Routine$/ })
    .evaluateAll(cells => cells.map(cell => cell.getBoundingClientRect().top));
  expect(headerTops.filter(top => top > titleBottom && top < titleBottom + 32)).toHaveLength(1);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('shows the tokens each run used', async ({ page, kombinat, time }) => {
    kombinat.addRoutine({ name: 'night-agent-tasks' });
    kombinat.addRun({
      routine: 'night-agent-tasks',
      startedAt: time.minutesAgo(60),
      tokens: TOKENS,
    });
    await page.goto('/runs');

    await expect(page.getByRole('columnheader', { name: 'Tokens' })).toBeVisible();
    await expect(page.getByRole('row', { name: /^night-agent-tasks/ })).toHaveAccessibleName(
      /1\.2M$/,
    );
  });

  test('keeps every edge of the header row still while filters are picked and cleared', async ({
    page,
    kombinat,
    time,
  }) => {
    kombinat.addRoutine({ name: 'triage-sentry' });
    kombinat.addRoutine({ name: 'post-release-monitoring' });
    kombinat.addRun({ routine: 'triage-sentry', status: 'failed', startedAt: time.minutesAgo(90) });
    kombinat.addRun({ routine: 'post-release-monitoring', startedAt: time.minutesAgo(30) });
    await page.goto('/runs');
    await expect(page.getByRole('row')).toHaveCount(3);

    const places = await pickAndClearFilters(page);
    console.log(JSON.stringify(places));

    expect(places.map(list => list.length)).toEqual(places.map(() => 1));
  });

  test('shows a picked routine of a usual length in full', async ({ page, kombinat, time }) => {
    kombinat.addRoutine({ name: 'remind-waiting-pull-requests' });
    kombinat.addRun({ routine: 'remind-waiting-pull-requests', startedAt: time.minutesAgo(30) });
    await page.goto('/runs');

    await pressCentre(page, 'button', 'Routine');
    await pressCentre(page, 'menuitemradio', 'remind-waiting-pull-requests');

    const pill = page.getByRole('button', { name: 'Routine: remind-waiting-pull-requests' });
    await expect(pill).toHaveAttribute('title', 'Routine: remind-waiting-pull-requests');
    const isCut = await pill.evaluate(button =>
      [...button.querySelectorAll('span')].some(span => span.scrollWidth > span.clientWidth),
    );
    expect(isCut).toBe(false);
  });
});

test('comes back to the same row under the pointer on Back from a run', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 150; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/runs');
  await expect(page.getByRole('row').nth(1)).toBeVisible();
  await page.mouse.move(640, 400);
  // The list loads older runs as it nears its end, so the wheel goes on past its first page.
  await expect(async () => {
    await page.mouse.wheel(0, 400);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(3600);
  }).toPass();
  const readPlace = () =>
    page.evaluate(
      () =>
        `${window.scrollY} ${document.elementFromPoint(640, 400)?.closest('tr')?.ariaRowIndex ?? null}`,
    );
  // The wheel's last scroll can land a frame later, so the place counts once it holds for a while.
  let place = '';
  await expect
    .poll(async () => {
      const before = place;
      place = await readPlace();
      return place === before;
    })
    .toBe(true);
  await page.mouse.click(1000, 400);
  await expect(page).toHaveURL(/\/runs\/inbox-triage\//);
  await page.evaluate(() => {
    const frames: string[] = [];
    Object.assign(window, { listFrames: frames });
    const sample = () => {
      if (location.pathname.endsWith('/runs')) {
        const shown = document.elementFromPoint(640, 400)?.closest('tr')?.ariaRowIndex ?? null;
        frames.push(`${window.scrollY} ${shown}`);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });

  await page.goBack();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Runs');
  await page.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const frames = await page.evaluate((): string[] => {
    const list: unknown = Reflect.get(window, 'listFrames');
    return Array.isArray(list) ? list.map(String) : [];
  });
  expect(new Set(frames)).toEqual(new Set([place]));
});
