const FONTS = ['13px "Geist Variable"', '13px "Geist Mono Variable"'];
const MOST_WAIT_AFTER_PAGE_MS = 100;

// The first render waits for the fonts of its text as it waits for its page's code, so the first
// frame is drawn in Geist and nothing reflows when the fonts arrive. Fonts still on their way a
// blink after the code swap in as before.
export async function loadWithFonts(page: Promise<void>): Promise<void> {
  const fonts = Promise.all(FONTS.map(font => document.fonts.load(font))).catch(() => []);
  await page;
  await Promise.race([fonts, new Promise(resolve => setTimeout(resolve, MOST_WAIT_AFTER_PAGE_MS))]);
}
