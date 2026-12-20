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

test('shows the first runs at the height they keep from the first frame', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.addInitScript(() => {
    const frames: string[] = [];
    Object.assign(window, { tableFrames: frames });
    const sample = () => {
      const table = document.querySelector('[data-slot=table]');
      const list = table?.parentElement?.parentElement?.parentElement;
      if (table && list) {
        const rows = table.querySelectorAll('tbody tr[data-index]').length;
        frames.push(`${rows > 0 ? 'rows' : 'no rows'} in ${list.getBoundingClientRect().height}px`);
      }
      if (frames.length < 30) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto('/runs');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');
  const readFrames = () =>
    page.evaluate((): string[] => {
      const frames: unknown = Reflect.get(window, 'tableFrames');
      return Array.isArray(frames) ? frames.map(String) : [];
    });
  await expect.poll(readFrames).toHaveLength(30);

  const frames = await readFrames();
  expect(new Set(frames)).toEqual(new Set([frames.at(-1)]));
  expect(frames.at(-1)).toMatch(/^rows/);
});
