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
