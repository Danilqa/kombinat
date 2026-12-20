const FONTS = ['13px "Geist Variable"', '13px "Geist Mono Variable"'];
const MOST_WAIT_AFTER_PAGE_MS = 100;

// Waits a blink after the code for the fonts, so the first frame is drawn in Geist with no reflow.
export async function loadWithFonts(page: Promise<void>): Promise<void> {
  const fonts = Promise.all(FONTS.map(font => document.fonts.load(font))).catch(() => []);
  await page;
  await Promise.race([fonts, new Promise(resolve => setTimeout(resolve, MOST_WAIT_AFTER_PAGE_MS))]);
}
