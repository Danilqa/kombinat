import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { expect, test } from '@playwright/test';
import { preparePage, waitForFonts } from './prepare-page';
import { STORYBOOK_URL } from './servers';

const storyIndexSchema = z.object({
  entries: z.record(z.string(), z.object({ id: z.string(), type: z.string() })),
});

const index = storyIndexSchema.parse(
  JSON.parse(readFileSync(new URL('../../design-system/dist/index.json', import.meta.url), 'utf8')),
);
const stories = Object.values(index.entries).filter(entry => entry.type === 'story');

for (const story of stories) {
  test(`story ${story.id}`, async ({ page }) => {
    await preparePage(page, STORYBOOK_URL);
    await page.goto(`${STORYBOOK_URL}/iframe.html?id=${story.id}&viewMode=story`, {
      waitUntil: 'networkidle',
    });
    await page.locator('#storybook-root > *').first().waitFor({ state: 'attached' });
    await waitForFonts(page);
    await expect(page).toHaveScreenshot(`${story.id}.png`, { fullPage: true });
  });
}
