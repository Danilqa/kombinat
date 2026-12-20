import type { Page } from '@playwright/test';

// Each frame until it stops, the left and right edges of every control in the page header's row:
// a filter as its whole pill, by its place, and the other controls by their names.
export function recordHeaderEdges(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string[]>(resolve => {
        const edges = new Set<string>();
        const sample = () => {
          const header = document.querySelector('h1')?.closest('.sticky');
          const filters = [...(header?.querySelectorAll('[data-slot=filter-menu]') ?? [])];
          const others = [...(header?.querySelectorAll('button, a') ?? [])].filter(
            control => !control.closest('[data-slot=filter-menu]'),
          );
          for (const [index, filter] of filters.entries()) {
            const { left, right } = filter.getBoundingClientRect();
            edges.add(`filter-${index} ${left} ${right}`);
          }
          for (const control of others) {
            const { left, right } = control.getBoundingClientRect();
            edges.add(
              `${control.getAttribute('aria-label') ?? control.textContent} ${left} ${right}`,
            );
          }
          if (document.body.hasAttribute('data-stop-edges')) resolve([...edges]);
          else requestAnimationFrame(sample);
        };
        sample();
      }),
  );
}

export function stopHeaderEdges(page: Page) {
  return page.evaluate(() => document.body.setAttribute('data-stop-edges', ''));
}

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
