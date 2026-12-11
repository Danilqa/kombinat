import { expect, test } from 'e2e/web-app';

// The browser runs in UTC, so the time input takes UTC times.
function toTimeInputValue(date: Date): string {
  return date.toISOString().slice(0, 16);
}

test('schedules a run at a picked time and cancels runs scheduled once', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'write-release-notes' });
  await page.goto('/routines/write-release-notes');
  const openMenu = () =>
    page.getByRole('button', { name: 'More ways to run write-release-notes' }).click();

  await openMenu();
  await page.getByRole('menuitem', { name: 'Pick a time…' }).click();
  const time = page.getByLabel('Run write-release-notes once at');
  await expect(time).toBeFocused();
  await time.fill(toTimeInputValue(new Date(Date.now() - 60 * 60_000)));
  await page.getByRole('button', { name: 'Schedule run' }).click();
  await expect(page.getByRole('alert')).toHaveText('Choose a time in the future');

  const inTwoDays = new Date(Date.now() + 2 * 24 * 60 * 60_000);
  inTwoDays.setUTCHours(10, 30, 0, 0);
  await time.fill(toTimeInputValue(inTwoDays));
  await page.getByRole('button', { name: 'Schedule run' }).click();
  await expect(time).toBeHidden();
  await openMenu();
  await page.getByRole('menuitem', { name: /^In 1 hour/ }).click();

  const cancelButtons = page.getByRole('button', { name: /^Cancel the run at / });
  await expect(cancelButtons).toHaveCount(2);
  await expect(page.getByText('2 runs, kept on this machine, not in git')).toBeVisible();
  await expect(cancelButtons.last()).toHaveAccessibleName(/, 10:30$/);
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Next run
    - definition:
      - time: /^in 1 hr\\./
  `);

  await cancelButtons.first().focus();
  await page.keyboard.press('Enter');
  await expect(cancelButtons).toHaveCount(1);
  await expect(cancelButtons.first()).toBeFocused();
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - term: Next run
    - definition:
      - time: /^(in [23] days|tomorrow) /
  `);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Scheduled once' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Run now write-release-notes' })).toBeFocused();
});

test('cancels another run scheduled once while the first one cancels', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'write-release-notes' });
  for (const minutesAhead of [60, 120]) {
    await page.request.post('/api/routines/write-release-notes/one-time-runs', {
      data: { at: time.minutesAgo(-minutesAhead) },
    });
  }
  await page.route(
    '**/one-time-runs/cancel',
    async route => {
      await page.waitForRequest('**/one-time-runs/cancel');
      await route.continue();
    },
    { times: 1 },
  );
  await page.goto('/routines/write-release-notes');
  const cancelButtons = page.getByRole('button', { name: /^Cancel the run at / });
  await expect(cancelButtons).toHaveCount(2);

  await cancelButtons.first().click();
  await cancelButtons.last().click();

  await expect(page.getByRole('heading', { name: 'Scheduled once' })).toBeHidden();
});

test('shows why a run scheduled once could not be cancelled', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'write-release-notes' });
  await page.request.post('/api/routines/write-release-notes/one-time-runs', {
    data: { at: time.minutesAgo(-60) },
  });
  await page.route('**/one-time-runs/cancel', route =>
    route.fulfill({ status: 500, json: { error: 'The schedule broke' } }),
  );
  await page.goto('/routines/write-release-notes');

  await page.getByRole('button', { name: /^Cancel the run at / }).click();

  await expect(page.getByRole('alert')).toHaveText('The schedule broke');
  await expect(page.getByRole('button', { name: /^Cancel the run at / })).toBeEnabled();
});
