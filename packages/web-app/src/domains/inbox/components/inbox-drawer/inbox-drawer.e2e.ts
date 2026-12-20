import { expect, test } from 'e2e/web-app';

test('groups the runs that ended since the last look and clears them as they are read', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  kombinat.addRoutine({ name: 'watch-incidents' });
  kombinat.lookAtInbox(time.minutesAgo(120));
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(300) });
  kombinat.addRun({
    routine: 'triage-sentry',
    status: 'timed_out',
    error: 'Killed after 55 minutes',
    startedAt: time.minutesAgo(60),
  });
  const fixed = kombinat.addRun({
    routine: 'fix-e2e-tests',
    resultText: 'Fixed the login spec and opened a pull request.',
    startedAt: time.minutesAgo(40),
  });
  kombinat.addRun({
    routine: 'watch-incidents',
    resultText: 'No open incidents.',
    startedAt: time.minutesAgo(20),
  });
  await page.goto('/runs');
  const inbox = page.getByRole('banner').getByRole('button', { name: /Inbox/ });
  await expect(inbox).toHaveAccessibleName('Inbox 3 unread');

  await inbox.click();

  const drawer = page.getByRole('dialog', { name: 'Inbox' });
  await expect(drawer.getByText('3 unread')).toBeAttached();
  await expect(drawer).toMatchAriaSnapshot(`
    - region "Needs a look":
      - heading "Needs a look"
      - list:
        - listitem:
          - link /^triage-sentry Timed out .+ ago .* Killed after 55 minutes$/
    - region "Has findings":
      - heading "Has findings"
      - list:
        - listitem:
          - link /^fix-e2e-tests .+ ago .* Fixed the login spec and opened a pull request\\.$/
    - region "Nothing to report":
      - heading "Nothing to report"
      - list:
        - listitem:
          - link /^watch-incidents .+ ago .* No open incidents\\.$/
  `);
  await expect(page.getByRole('heading', { name: 'Runs', level: 1 })).toBeVisible();

  await drawer.getByRole('link', { name: /^fix-e2e-tests/ }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(fixed.id);
  await expect(drawer.getByRole('region', { name: 'Has findings' })).toHaveCount(0);
  await expect(inbox).toHaveAccessibleName('Inbox 2 unread');

  await drawer.getByRole('button', { name: 'Mark as read' }).click();

  await expect(
    drawer.getByText('You are all caught up. New runs show up here when they finish.'),
  ).toBeVisible();
  await expect(inbox).toHaveAccessibleName('Inbox');

  await drawer.getByRole('button', { name: 'Close' }).click();
  await expect(drawer).toBeHidden();
});

test('empties at once when all is marked read, and shows the runs again when that fails', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'watch-incidents' });
  kombinat.lookAtInbox(time.minutesAgo(120));
  kombinat.addRun({
    routine: 'watch-incidents',
    resultText: 'No open incidents.',
    startedAt: time.minutesAgo(20),
  });
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route('**/api/inbox/read', async route => {
    await isAnswered;
    await route.fulfill({ status: 500, json: { error: 'The state folder is read-only' } });
  });
  await page.goto('/runs');
  const inbox = page.getByRole('banner').getByRole('button', { name: /Inbox/ });
  await inbox.click();
  const drawer = page.getByRole('dialog', { name: 'Inbox' });

  await drawer.getByRole('button', { name: 'Mark as read' }).click();

  await expect(
    drawer.getByText('You are all caught up. New runs show up here when they finish.'),
  ).toBeVisible();
  await expect(inbox).toHaveAccessibleName('Inbox');
  await expect(drawer).toBeFocused();
  answer();
  await expect(drawer.getByText('The state folder is read-only')).toBeVisible();
  await expect(drawer.getByRole('link', { name: /^watch-incidents/ })).toBeVisible();
  await expect(inbox).toHaveAccessibleName('Inbox 1 unread');
});

test('a succeeded run that was blocked from an action needs a look', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  kombinat.lookAtInbox(time.minutesAgo(120));
  kombinat.addRun({
    routine: 'fix-e2e-tests',
    resultText: 'Fixed the login spec on a branch.',
    startedAt: time.minutesAgo(40),
    blockedActions: [{ tool: 'Bash', preview: 'git push', rules: ['Bash(git push *)'] }],
  });

  await page.goto('/inbox');

  await expect(page).toHaveURL(/\/routines$/);
  await expect(page.getByRole('heading', { name: 'Routines', level: 1 })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Inbox' }).getByRole('region'))
    .toMatchAriaSnapshot(`
    - heading "Needs a look"
    - list:
      - listitem:
        - link /^fix-e2e-tests Succeeded .+ ago .* 1 blocked Fixed the login spec on a branch\\.$/
  `);
});

test('opens at /inbox with the page in its place and the footer below the loading state', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.addInitScript(() => {
    const shifts: number[] = [];
    Object.assign(window, { layoutShifts: shifts });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) shifts.push(Number(Reflect.get(entry, 'value')));
    }).observe({ type: 'layout-shift', buffered: true });
  });
  let answer = () => {};
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route('**/api/routines', async route => {
    await isAnswered;
    await route.continue();
  });
  await page.goto('/inbox');
  await expect(page).toHaveURL(/\/routines$/);
  await expect(page.getByRole('dialog', { name: 'Inbox' })).toBeVisible();

  await expect(page.getByRole('contentinfo')).not.toBeInViewport();
  answer();

  await expect(page.getByRole('heading', { name: 'Routines', level: 1 })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeInViewport();
  const shifts = await page.evaluate((): unknown => Reflect.get(window, 'layoutShifts'));
  expect(shifts).toEqual([]);
});

test('closes on Escape', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  await page.goto('/');
  await page.getByRole('banner').getByRole('button', { name: 'Inbox' }).click();
  const drawer = page.getByRole('dialog', { name: 'Inbox' });
  await expect(drawer).toBeVisible();

  await page.keyboard.press('Escape');

  await expect(drawer).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('opens the Inbox from beside the search and closes it for the run that is opened', async ({
    page,
    kombinat,
    time,
  }) => {
    kombinat.addRoutine({ name: 'triage-sentry' });
    kombinat.lookAtInbox(time.minutesAgo(120));
    kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(60) });
    const latest = kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(30) });
    await page.goto('/');
    const inbox = page.getByRole('banner').getByRole('button', { name: /Inbox/ });
    await expect(inbox).toHaveAccessibleName('Inbox 2 unread');

    await inbox.tap();
    const drawer = page.getByRole('dialog', { name: 'Inbox' });
    await drawer
      .getByRole('link', { name: /^triage-sentry/ })
      .first()
      .tap();

    await expect(drawer).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(latest.id);
    await expect(inbox).toHaveAccessibleName('Inbox 1 unread');
  });
});

test.describe('on a wide screen', () => {
  test.use({ viewport: { width: 1512, height: 982 } });

  test('slides out beside the page at the size and place it had', async ({ page }) => {
    await page.goto('/runs');
    await page.getByRole('banner').getByRole('button', { name: /Inbox/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Inbox' });
    await expect(drawer).toBeVisible();
    await expect.poll(() => drawer.evaluate(element => element.getAnimations().length)).toBe(0);

    // Reads the panel on every frame until it is gone.
    const [open, ...closing] = await drawer.evaluate(
      element =>
        new Promise<string[]>(resolve => {
          const read = () => {
            const { top, height } = element.getBoundingClientRect();
            return `${top} ${height} ${getComputedStyle(element).boxShadow}`;
          };
          const frames = [read()];
          const readUntilGone = () => {
            if (!element.isConnected) {
              resolve(frames);
              return;
            }
            frames.push(read());
            requestAnimationFrame(readUntilGone);
          };
          new MutationObserver(() => {
            if (element.dataset['state'] === 'closed') requestAnimationFrame(readUntilGone);
          }).observe(element, { attributeFilter: ['data-state'] });
          element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }),
    );

    expect(closing.length).toBeGreaterThan(1);
    expect(new Set(closing)).toEqual(new Set([open]));
  });
});
