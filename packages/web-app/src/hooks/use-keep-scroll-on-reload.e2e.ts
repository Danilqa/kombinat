import { expect, test } from 'e2e/web-app';

test('keeps the place on a long page after a reload', async ({ page }) => {
  await page.goto('/templates');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Start from a template');
  // Geist swaps in after the first paint, and its wider labels wrap.
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);

  await page.reload();

  await expect(title).toHaveText('Start from a template');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);
});

test('lets a scroll of the page itself, such as a drag of the scrollbar, take over', async ({
  page,
}) => {
  await page.goto('/templates');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Start from a template');
  await page.evaluate(() => document.fonts.ready);
  // A place lower than the page reaches after the reload, so it keeps waiting for the page to grow.
  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '3000px';
    document.body.append(spacer);
    window.scrollTo(0, 3000);
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(3000);
  await page.reload();
  await expect(title).toHaveText('Start from a template');
  const maxTop = () =>
    page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(await maxTop());

  await page.evaluate(() => window.scrollTo(0, 100));
  await page.evaluate(() => {
    const grown = document.createElement('div');
    grown.style.height = '50px';
    document.body.append(grown);
  });

  await page.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  expect(await page.evaluate(() => window.scrollY)).toBe(100);
});

test('shows a long list at its place from its first frame after a reload', async ({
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
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(640, 400);
  // Past the first page of runs, so the place needs the rows of the next one.
  for (let step = 0; step < 10; step++) await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(4000);
  const rowAt = () =>
    page.evaluate(() => document.elementFromPoint(640, 400)?.closest('tr')?.ariaRowIndex ?? null);
  const row = await rowAt();
  // The place and the row under the pointer on each frame that shows the page.
  await page.addInitScript(() => {
    const frames: string[] = [];
    Object.assign(window, { shownFrames: frames });
    const sample = () => {
      const main = document.querySelector('main');
      const isLoading =
        main === null ||
        main.closest('[data-page-loading]') !== null ||
        main.querySelector('[data-page-loading]') !== null;
      if (!isLoading) {
        const row = document.elementFromPoint(640, 400)?.closest('tr')?.ariaRowIndex ?? null;
        frames.push(`${window.scrollY} ${row}`);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });

  await page.reload();

  await expect.poll(rowAt).toBe(row);
  const frames = await page.evaluate((): string[] => {
    const shown: unknown = Reflect.get(window, 'shownFrames');
    return Array.isArray(shown) ? shown.map(String) : [];
  });
  expect(new Set(frames)).toEqual(new Set([`4000 ${row}`]));
});
