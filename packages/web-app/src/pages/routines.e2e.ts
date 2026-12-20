import { expect, pressCentre, recordMoves, stopRecording, test } from 'e2e/web-app';

// Idle pages poll every 15 seconds.
const NEW_RUN_TIMEOUT_MS = 25_000;
// Well under the poll, so only the daemon's change stream gets the run there in time.
const LIVE_UPDATE_TIMEOUT_MS = 3000;

test('lists each routine with its schedule, agent and last run', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({
    name: 'triage-sentry',
    description: 'Triages new Sentry issues',
    schedule: '0 8 * * 1-5',
    model: 'claude-sonnet-5-5',
  });
  kombinat.addRun({ routine: 'triage-sentry', status: 'failed', startedAt: time.minutesAgo(90) });
  kombinat.addRoutine({
    name: 'say-hello',
    agent: 'command',
    command: 'echo Hello',
    enabled: false,
  });

  await page.goto('/');

  await expect(page.getByRole('columnheader', { name: 'Routine 2' })).toBeVisible();
  const triage = page.getByRole('row', { name: /triage-sentry/ });
  await expect(triage).toContainText('Triages new Sentry issues');
  await expect(triage).not.toContainText('0 8 * * 1-5');
  await triage.getByText('Weekdays at 08:00').hover();
  await expect(page.getByRole('tooltip')).toHaveText('0 8 * * 1-5');
  await expect(triage).toContainText('claude-sonnet-5-5');
  await expect(triage.getByRole('link', { name: /Failed/ })).toBeVisible();
  const sayHello = page.getByRole('row', { name: /say-hello/ });
  await expect(sayHello).toContainText('Disabled');
  await expect(sayHello).toContainText('Manual');
  await expect(sayHello).toContainText('Never run');
  await expect(page.getByRole('button', { name: /daemon status/ })).toHaveText(/0 of 3 running/);
});

test('shows the routines of a group alone, picked from the group filter', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'skill-audit', group: 'skill-loop' });
  kombinat.addRoutine({ name: 'review-retro', group: 'skill-loop' });
  kombinat.addRoutine({ name: 'on-call-triage', group: 'on-call' });
  kombinat.addRoutine({ name: 'say-hello' });
  await page.goto('/');

  await expect(page.getByRole('row')).toHaveCount(5);
  await page.getByRole('button', { name: 'Group', exact: true }).click();
  const skillLoop = page.getByRole('menuitemradio', { name: /Skill loop/ });
  await expect(skillLoop).toHaveText(/Skill loop\s*2/);
  await skillLoop.click();
  await expect(page).toHaveURL(/\?group=skill-loop$/);
  await expect(page.getByRole('row')).toHaveCount(3);
  await expect(page.getByRole('row', { name: /skill-audit/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /review-retro/ })).toBeVisible();

  await page
    .getByRole('row', { name: /skill-audit/ })
    .getByRole('link', { name: 'skill-audit' })
    .click();
  await page.getByRole('definition').getByRole('link', { name: 'skill-loop' }).click();
  await expect(page.getByRole('button', { name: 'Group: Skill loop' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(3);
});

test('lists the routines without a group under No group', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'skill-audit', group: 'skill-loop' });
  kombinat.addRoutine({ name: 'say-hello' });
  await page.goto('/');

  await page.getByRole('button', { name: 'Group', exact: true }).click();
  await page.getByRole('menuitemradio', { name: /No group/ }).click();
  await expect(page).toHaveURL(/\?group=none$/);
  await expect(page.getByRole('button', { name: 'Group: None' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('row', { name: /say-hello/ })).toBeVisible();
});

test('searches the groups once the filter has more than ten', async ({ page, kombinat }) => {
  const groups = ['alerts', 'billing', 'docs', 'growth', 'inbox', 'infra', 'legal', 'ops', 'sales'];
  for (const group of groups) kombinat.addRoutine({ name: `${group}-check`, group });
  kombinat.addRoutine({ name: 'skill-audit', group: 'skill-loop' });
  await page.goto('/');

  await page.getByRole('button', { name: 'Group', exact: true }).click();
  await expect(page.getByRole('searchbox', { name: 'Search groups' })).toBeFocused();
  await page.keyboard.type('skill');
  await expect(page.getByRole('menuitemradio')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\?group=skill-loop$/);
  await expect(page.getByRole('row')).toHaveCount(2);
});

test('keeps the page still when a group filter leaves fewer routines', async ({
  page,
  kombinat,
}) => {
  for (let index = 0; index < 30; index += 1) {
    kombinat.addRoutine({ name: `check-${index}`, group: 'checks' });
  }
  kombinat.addRoutine({ name: 'skill-audit', group: 'skill-loop-with-a-long-name' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByRole('row')).toHaveCount(32);
  await page.mouse.wheel(0, 2000);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const title = page.getByRole('heading', { level: 1 });
  const titleBox = await title.boundingBox();
  const trigger = await page.getByRole('button', { name: 'Group', exact: true }).boundingBox();
  await page.mouse.click((trigger?.x ?? 0) + 8, (trigger?.y ?? 0) + 8);
  const menu = page.getByRole('menu');
  await menu.evaluate(shown => Promise.all(shown.getAnimations().map(({ finished }) => finished)));
  const menuBox = await menu.boundingBox();
  const menuLefts = page.evaluate(
    () =>
      new Promise<number[]>(resolve => {
        const lefts: number[] = [];
        const sample = () => {
          const shown = document.querySelector('[role=menu]');
          if (shown) {
            lefts.push(shown.getBoundingClientRect().left);
            requestAnimationFrame(sample);
          } else {
            resolve(lefts);
          }
        };
        requestAnimationFrame(sample);
      }),
  );

  await page.getByRole('menuitemradio', { name: /Skill loop with a long name/ }).click();

  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(menu).toBeHidden();
  expect(await title.boundingBox()).toEqual(titleBox);
  await expect(page.getByRole('row', { name: /skill-audit/ })).toBeInViewport();
  expect(new Set(await menuLefts)).toEqual(new Set([menuBox?.x]));
  const clear = await page.getByRole('button', { name: 'Clear the group filter' }).boundingBox();
  await page.mouse.click((clear?.x ?? 0) + 8, (clear?.y ?? 0) + 8);
  await expect(page.getByRole('row')).toHaveCount(32);
  expect(await title.boundingBox()).toEqual(titleBox);
});

test('keeps the page where it is when a control of the sticky headers takes focus', async ({
  page,
  kombinat,
}) => {
  for (let index = 0; index < 40; index += 1) {
    kombinat.addRoutine({ name: `check-${index}`, group: 'checks' });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByRole('row')).toHaveCount(41);
  await page.mouse.move(640, 500);
  await page.mouse.wheel(0, 480);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400);
  const scrollY = await page.evaluate(() => window.scrollY);
  const group = page.getByRole('button', { name: 'Group', exact: true });
  const viewOptions = page.getByRole('button', { name: 'View options' });

  for (const control of [page.getByRole('button', { name: /daemon status/ }), group]) {
    await control.focus();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  }
  await page.keyboard.press('Tab');
  await expect(viewOptions).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(group).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(group).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

  await page.getByRole('link', { name: 'New routine' }).focus();
  for (let index = 0; index < 12; index += 1) {
    await page.keyboard.press('Tab');
    const { top, bottom, headerBottom } = await page.evaluate(() => {
      const focused = document.activeElement?.getBoundingClientRect();
      const header = document.querySelector('h1')?.closest('.sticky')?.getBoundingClientRect();
      return { top: focused?.top, bottom: focused?.bottom, headerBottom: header?.bottom };
    });
    expect(top).toBeGreaterThanOrEqual(headerBottom ?? Infinity);
    expect(bottom).toBeLessThanOrEqual(720);
  }
});

test('keeps every edge of the header row still while a group is picked and cleared', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry', group: 'on-call' });
  kombinat.addRoutine({ name: 'skill-audit', group: 'skill-loop-with-a-long-name' });
  await page.goto('/');
  await expect(page.getByRole('row')).toHaveCount(3);
  const header = page.locator('.sticky', { has: page.getByRole('heading', { level: 1 }) });
  const moves = recordMoves(header.locator('button, a'), {
    edges: ['left', 'right'],
    isUntilStopped: true,
  });

  await pressCentre(page, 'button', 'Group');
  await pressCentre(page, 'menuitemradio', /^On call/);
  await expect(page.getByRole('row')).toHaveCount(2);
  await pressCentre(page, 'button', 'Group: On call');
  await pressCentre(page, 'menuitemradio', /^Skill loop with a long name/);
  await expect(page.getByRole('row', { name: /skill-audit/ })).toBeVisible();
  await pressCentre(page, 'button', 'View options');
  await pressCentre(page, 'menuitemcheckbox', 'Token usage');
  await page.keyboard.press('Escape');
  await pressCentre(page, 'button', 'Clear the group filter');
  await expect(page.getByRole('row')).toHaveCount(3);
  await stopRecording(page);

  expect((await moves).map(places => places.length)).toEqual([1, 1, 1]);
});

test('routines without groups show no group filter', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'say-hello' });
  await page.goto('/');
  await expect(page.getByRole('row', { name: /say-hello/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Group/ })).toHaveCount(0);
});

test('names the account of each routine once routines run on more than one', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'say-hello', agent: 'command', command: 'echo Hello' });
  await page.goto('/');
  await expect(page.getByRole('columnheader', { name: 'Routine 2' })).toBeVisible();
  await expect(page.getByText(/^Account /)).toHaveCount(0);

  kombinat.addRoutine({ name: 'water-plants', agent: 'codex', account: 'personal' });
  await expect(page.getByRole('columnheader', { name: 'Routine 3' })).toBeVisible({
    timeout: NEW_RUN_TIMEOUT_MS,
  });
  await expect(page.getByRole('row', { name: /water-plants/ })).toContainText('Account personal');
  await expect(page.getByRole('row', { name: /triage-sentry/ })).toContainText('Account primary');
  await expect(page.getByRole('row', { name: /say-hello/ })).not.toContainText('Account');
});

test('marks the schedule of routines that run on webhooks', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'triage-sentry', schedule: '0 8 * * 1-5', webhook: true });
  kombinat.addRoutine({ name: 'review-pr', webhook: true });
  kombinat.addRoutine({ name: 'say-hello' });
  await page.goto('/');

  const triageMark = page
    .getByRole('row', { name: /triage-sentry/ })
    .getByRole('img', { name: 'Also runs on webhook' });
  await expect(triageMark).toBeVisible();
  await expect(
    page.getByRole('row', { name: /review-pr/ }).getByRole('img', { name: 'Runs on webhook' }),
  ).toBeVisible();
  await expect(page.getByRole('row', { name: /say-hello/ }).getByRole('img')).toHaveCount(0);
  await triageMark.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Also runs on webhook');
});

test('shows a run the moment the daemon records it', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  const changeStream = page.waitForResponse('**/api/events');
  await page.goto('/');
  await changeStream;
  const row = page.getByRole('row', { name: /triage-sentry/ });
  await expect(row).toContainText('Never run');

  kombinat.addRun({ routine: 'triage-sentry', status: 'failed', startedAt: time.minutesAgo(1) });

  await expect(row.getByRole('link', { name: /Failed/ })).toBeVisible({
    timeout: LIVE_UPDATE_TIMEOUT_MS,
  });
});

test('lets go of the change stream while the tab is hidden', async ({ page, kombinat, time }) => {
  const setHidden = (isHidden: boolean) =>
    page.evaluate(hidden => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: hidden ? 'hidden' : 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    }, isHidden);
  kombinat.addRoutine({ name: 'triage-sentry' });
  const changeStream = page.waitForResponse('**/api/events');
  await page.goto('/');
  await changeStream;
  const row = page.getByRole('row', { name: /triage-sentry/ });
  await expect(row).toContainText('Never run');

  const closed = page.waitForEvent('requestfailed', request =>
    request.url().endsWith('/api/events'),
  );
  await setHidden(true);
  await closed;
  kombinat.addRun({ routine: 'triage-sentry', status: 'failed', startedAt: time.minutesAgo(1) });
  const reopened = page.waitForResponse('**/api/events');
  await setHidden(false);
  await reopened;

  await expect(row.getByRole('link', { name: /Failed/ })).toBeVisible({
    timeout: LIVE_UPDATE_TIMEOUT_MS,
  });
});

test('keeps counting the time since the last run', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(1) });
  await page.clock.install();
  await page.goto('/');
  const row = page.getByRole('row', { name: /triage-sentry/ });
  await expect(row).toContainText('1 min. ago');

  await page.clock.runFor(5 * 60_000);

  await expect(row).toContainText('6 min. ago');
});

test('schedules a run once later from the list without opening the routine', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'write-release-notes' });
  await page.goto('/');
  const row = page.getByRole('row', { name: /write-release-notes/ });

  await row.getByRole('button', { name: 'More ways to run write-release-notes' }).click();
  await page.getByRole('menuitem', { name: /^In 1 hour/ }).click();

  await expect(row).toContainText('in 1 hr.');
  await expect(page.getByRole('tooltip')).toHaveText(/^Runs once at .+/);
  await expect(page).toHaveURL(/\/routines$/);
});

test('runs a routine on demand and shows its output', async ({ page, kombinat }) => {
  test.slow();
  kombinat.addRoutine({ name: 'say-hello', agent: 'command', command: 'echo Hello from Kombinat' });
  await page.goto('/');

  await page.getByRole('button', { name: 'Run now say-hello' }).click();

  const lastRun = page
    .getByRole('row', { name: /say-hello/ })
    .getByRole('link', { name: /Succeeded/ });
  await expect(lastRun).toBeVisible({ timeout: NEW_RUN_TIMEOUT_MS });
  await lastRun.click();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Trigger
    - definition: Manual
    - text: Result
    - paragraph: Hello from Kombinat
  `);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  await expect(page.getByRole('tabpanel')).toMatchAriaSnapshot(`
    - paragraph: Hello from Kombinat
  `);
});

test('runs a routine from a webhook with its request body', async ({ page, kombinat }) => {
  test.slow();
  kombinat.addRoutine({
    name: 'echo-payload',
    agent: 'command',
    command: 'grep pullRequest',
    webhook: true,
  });

  const response = await page.request.post('/api/routines/echo-payload/webhook', {
    data: { pullRequest: 42 },
  });
  expect(response.status()).toBe(200);
  await page.goto('/');

  const lastRun = page
    .getByRole('row', { name: /echo-payload/ })
    .getByRole('link', { name: /Succeeded/ });
  await expect(lastRun).toBeVisible({ timeout: NEW_RUN_TIMEOUT_MS });
  await lastRun.click();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Trigger
    - definition: Webhook
    - text: Result
    - paragraph: '{"pullRequest":42}'
  `);
});

test('runs a routine only for the webhooks its gate lets through', async ({ page, kombinat }) => {
  test.slow();
  kombinat.addRoutine({
    name: 'triage-issue',
    agent: 'command',
    command: 'cat',
    webhook: true,
    webhookGate:
      'printenv KOMBINAT_WEBHOOK_HEADERS | grep -q s3cret || exit 1; grep -q create || exit 78',
  });
  const url = '/api/routines/triage-issue/webhook';
  const headers = { 'x-secret': 's3cret' };

  const unsigned = await page.request.post(url, { data: { action: 'create' } });
  expect(unsigned.status()).toBe(401);
  const updated = await page.request.post(url, { headers, data: { action: 'update' } });
  expect(await updated.json()).toEqual({ ok: true, runId: null });
  const created = await page.request.post(url, { headers, data: { action: 'create' } });
  expect(await created.json()).toEqual({ ok: true, runId: expect.any(String) });
  await page.goto('/routines/triage-issue');

  await expect(page.getByRole('tab', { name: 'Runs 1' })).toBeVisible({
    timeout: NEW_RUN_TIMEOUT_MS,
  });
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Webhook gate
    - definition: printenv KOMBINAT_WEBHOOK_HEADERS | grep -q s3cret || exit 1; grep -q create || exit 78
  `);
});

test('opens the queue of a routine from the count of the runs that wait', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-issue', webhook: true });
  kombinat.addQueuedWebhook({
    routine: 'triage-issue',
    payload: '{"issue":"ENG-1"}',
    minutesAgo: 3,
  });
  kombinat.addQueuedWebhook({ routine: 'triage-issue', payload: '', minutesAgo: 1 });
  await page.goto('/');

  await page.getByRole('link', { name: '2 queued for triage-issue' }).click();

  await expect(page).toHaveURL(/\/routines\/triage-issue\?tab=queue$/);
  await expect(page.getByRole('tab', { name: 'Queue 2' })).toHaveAttribute('aria-selected', 'true');
  const runs = page.getByRole('tabpanel').getByRole('listitem');
  await expect(runs.first()).toContainText(/^Next.*Webhook.*queued .*17 B\{"issue":"ENG-1"\}$/);
  await expect(runs.last()).toContainText(/^#2.*Webhook.*queued .*Empty body$/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('closes a menu with a tap outside without opening the routine under it', async ({
    page,
    kombinat,
  }) => {
    kombinat.addRoutine({ name: 'triage-sentry' });
    await page.goto('/');
    const link = await page.getByRole('link', { name: 'triage-sentry' }).boundingBox();
    await page.getByRole('button', { name: 'View options' }).tap();
    await expect(page.getByRole('menu')).toBeVisible();

    await page.touchscreen.tap((link?.x ?? 0) + 8, (link?.y ?? 0) + 8);

    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page).toHaveURL(/\/routines$/);
    await page.getByRole('link', { name: 'triage-sentry' }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('triage-sentry');
  });
});
