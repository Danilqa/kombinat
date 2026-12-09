import { expect, test } from '@playwright/test';
import { preparePage, settlePage } from './prepare-page';
import { WEBSITE_URL } from './servers';

const PAGES = [
  '/',
  '/routines/pr-review-sweep',
  '/runs',
  '/runs/pr-review-sweep/lava-0915-09122026',
  '/runs/write-release-notes/tundra-1358-09122026',
  '/runs/new',
  '/calendar',
  '/insights',
  '/inbox',
  '/templates',
  '/templates/on-call-engineer',
];

for (const path of PAGES) {
  test(`page ${path}`, async ({ page }) => {
    await preparePage(page, WEBSITE_URL);
    await page.goto(`${WEBSITE_URL}${path}`, { waitUntil: 'networkidle' });
    await page.setViewportSize(
      await page.evaluate(() => ({
        width: window.innerWidth,
        height: document.documentElement.scrollHeight,
      })),
    );
    await settlePage(page);
    const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '--');
    await expect(page).toHaveScreenshot(`${name}.png`);
  });
}
