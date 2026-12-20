import { expect, test, type Page } from 'e2e/web-app';

type Locator = ReturnType<Page['locator']>;

interface OutlineFrame {
  radius: string;
  isVisible: boolean;
}

// Samples the outline of the row's first cell on every frame while the pointer moves.
async function sampleOutline(row: Locator, move: () => Promise<void>): Promise<OutlineFrame[]> {
  const sampling = row.evaluate(
    element =>
      new Promise<OutlineFrame[]>((resolve, reject) => {
        const cell = element.querySelector('td');
        if (!cell) {
          reject(new Error('The row has no cells'));
          return;
        }
        const checkIsShadowVisible = (shadow: string) =>
          [...shadow.matchAll(/rgba\([^)]*, ([\d.]+)\)/g)].some(([, alpha]) => Number(alpha) > 0);
        const frames: OutlineFrame[] = [];
        const start = performance.now();
        const sample = () => {
          // The outline may be drawn by the cell or by its ::before.
          for (const pseudo of [null, '::before']) {
            const style = getComputedStyle(cell, pseudo);
            frames.push({
              radius: style.borderTopLeftRadius,
              isVisible: Number(style.opacity) > 0 && checkIsShadowVisible(style.boxShadow),
            });
          }
          if (performance.now() - start < 600) requestAnimationFrame(sample);
          else resolve(frames);
        };
        sample();
      }),
  );
  await move();
  return sampling;
}

test('keeps the round corners of a row outline while it fades in and out', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'say-hello' });
  await page.goto('/');
  // An open menu hides the rest of the page from the accessibility tree.
  const row = page.locator('tbody tr', { hasText: 'triage-sentry' });
  const box = await row.boundingBox();
  if (!box) throw new Error('The row is not on screen');

  const entering = await sampleOutline(row, () =>
    page.mouse.move(box.x + box.width / 2, box.y + box.height / 2),
  );
  const leaving = await sampleOutline(row, () => page.mouse.move(box.x + box.width / 2, 1));
  await row.getByRole('button', { name: 'More ways to run triage-sentry' }).click();
  await page.mouse.move(box.x + box.width / 2, 1);
  const closingMenu = await sampleOutline(row, () => page.keyboard.press('Escape'));

  for (const frames of [entering, leaving, closingMenu]) {
    expect(frames.some(frame => frame.isVisible)).toBe(true);
    expect(frames.filter(frame => frame.isVisible && frame.radius !== '8px')).toEqual([]);
  }
});
