import { expect, test, type Page } from '@playwright/test';
import { preparePage, settlePage } from './prepare-page';
import { WEBSITE_URL } from './servers';

const PAGES = [
  '/',
  '/routines',
  '/flows',
  '/flows/product-discovery',
  '/flows/product-discovery/runs/product-discovery/meadow-0130-09122026',
  '/flows/product-discovery/runs/night-agent-tasks/mint-0259-09122026',
  '/routines/night-agent-tasks',
  '/runs',
  '/runs/on-call-engineer/olive-1300-09122026',
  '/runs/write-release-notes/tundra-1358-09122026',
  '/runs/new',
  '/calendar',
  '/insights',
  '/inbox',
  '/templates',
  '/templates/on-call-engineer',
  '/docs',
];

async function getSettledHeight(page: Page): Promise<number> {
  await expect(page.getByRole('status').filter({ hasText: 'Loading…' })).toHaveCount(0);
  let height = 0;
  await expect
    .poll(
      async () => {
        const previous = height;
        height = await page.evaluate(() => document.documentElement.scrollHeight);
        return height === previous;
      },
      { intervals: [500] },
    )
    .toBe(true);
  return height;
}

for (const path of PAGES) {
  test(`page ${path}`, async ({ page }) => {
    await preparePage(page, WEBSITE_URL);
    await page.goto(`${WEBSITE_URL}${path}`, { waitUntil: 'networkidle' });
    const width = await page.evaluate(() => window.innerWidth);
    await page.setViewportSize({ width, height: await getSettledHeight(page) });
    await settlePage(page);
    const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '--');
    await expect(page).toHaveScreenshot(`${name}.png`);
  });
}
