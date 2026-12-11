import { expect, test } from 'e2e/web-app';

test('removes one queued run or all of them, and moves the focus on', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-issue', webhook: true });
  for (const [issue, minutesAgo] of [
    ['ENG-1', 3],
    ['ENG-2', 2],
    ['ENG-3', 1],
  ] as const) {
    kombinat.addQueuedWebhook({
      routine: 'triage-issue',
      payload: `{"issue":"${issue}"}`,
      minutesAgo,
    });
  }
  await page.goto('/routines/triage-issue?tab=queue');

  const runs = page.getByRole('tabpanel').getByRole('listitem');
  await expect(runs).toHaveCount(3);
  await page.getByRole('button', { name: 'Remove queued run 1' }).click();
  await expect(runs).toHaveCount(2);
  await expect(runs.first()).toContainText('ENG-2');
  await expect(page.getByRole('button', { name: 'Remove queued run 1' })).toBeFocused();

  await page.getByRole('button', { name: 'Cancel all the queued runs' }).click();
  await expect(page.getByText(/^Nothing waits\./)).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Queue 0' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^(Run now|Running) triage-issue$/ }),
  ).toBeFocused();
});
