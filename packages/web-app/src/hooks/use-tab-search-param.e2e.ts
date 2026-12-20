import { expect, test } from 'e2e/web-app';

test('a filter change made while the one before it loads builds on that one', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRun({ routine: 'triage-sentry', startedAt: time.minutesAgo(30) });
  await page.goto('/runs?routine=triage-sentry&status=succeeded');
  await expect(page.getByRole('button', { name: 'Clear the status filter' })).toBeVisible();
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route(/\/api\/runs\?/, async route => {
    await isAnswered;
    await route.continue();
  });

  await page.getByRole('button', { name: 'Clear the routine filter' }).click();
  await page.getByRole('button', { name: 'Clear the status filter' }).click();
  answer();

  await expect(page).toHaveURL(/\/runs$/);
  await expect(page.getByRole('button', { name: 'Status', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Routine', exact: true })).toBeVisible();
});
