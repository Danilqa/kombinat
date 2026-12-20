import { expect, test } from 'e2e/web-app';

const DAY_MINUTES = 24 * 60;

test('keeps every column where it was when the period changes the tokens', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(5),
    tokens: { input: 100, output: 900, cacheWrite: 0, cacheRead: 0 },
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(20 * DAY_MINUTES),
    // Wider than the header of the column, as 123.5M.
    tokens: { input: 456_789, output: 3_000_000, cacheWrite: 20_000_000, cacheRead: 100_000_000 },
  });
  await page.goto('/insights');
  const table = page.getByRole('table');
  await expect(table.getByRole('row', { name: /night-agent-tasks/ })).toContainText('1K');
  const listColumns = () =>
    table
      .getByRole('columnheader')
      .evaluateAll(heads => heads.map(head => head.getBoundingClientRect().left));
  const columns = await listColumns();

  await page.getByRole('tab', { name: '30 days' }).click();
  await expect(table.getByRole('row', { name: /night-agent-tasks/ })).toContainText('123.5M');

  expect(await listColumns()).toEqual(columns);
});
