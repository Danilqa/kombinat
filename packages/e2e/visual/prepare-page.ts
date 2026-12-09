import type { Page } from '@playwright/test';

const NOW = new Date('2026-12-09T14:00:00Z');

export async function preparePage(page: Page, origin: string) {
  await page.clock.setFixedTime(NOW);
  await page.route(
    url => url.origin !== origin,
    route => route.abort(),
  );
}

export async function waitForFonts(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}
