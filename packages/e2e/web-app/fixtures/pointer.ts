import type { Page } from '@playwright/test';

// Real pointer events at the centre: a mouse click, or a tap on a touch screen.
export async function pressCentre(
  page: Page,
  role: 'button' | 'menuitemradio' | 'menuitemcheckbox',
  name: string | RegExp,
) {
  const box = await page.getByRole(role, { name, exact: true }).boundingBox();
  const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
