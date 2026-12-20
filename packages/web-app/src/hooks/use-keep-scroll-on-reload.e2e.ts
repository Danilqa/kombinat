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
