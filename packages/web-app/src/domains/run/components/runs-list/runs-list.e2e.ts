import { expect, test } from 'e2e/web-app';

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('shows the tokens each run used', async ({ page, kombinat, time }) => {
    kombinat.addRoutine({ name: 'night-agent-tasks' });
    kombinat.addRun({
      routine: 'night-agent-tasks',
      startedAt: time.minutesAgo(60),
      tokens: { input: 1000, output: 9000, cacheWrite: 90_000, cacheRead: 1_100_000 },
    });
    await page.goto('/routines/night-agent-tasks');

    await expect(page.getByRole('columnheader', { name: 'Tokens' })).toBeVisible();
    await expect(page.getByRole('row', { name: /1\.2M$/ })).toHaveCount(1);
  });
});

test('shows why older runs did not load at the end of the list, where they were due', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.route(/\/api\/runs\?.*cursor=/, route =>
    route.fulfill({ status: 500, json: { error: 'The older runs broke' } }),
  );
  await page.goto('/routines/inbox-triage');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');

  const error = page.getByRole('alert');
  await expect(async () => {
    await page.keyboard.press('End');
    await expect(error).toHaveText('The older runs broke', { timeout: 1000 });
  }).toPass();
  await page.keyboard.press('End');

  await expect(error).toBeInViewport();
});
