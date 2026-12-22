import { expect, recordMoves, test, type Page } from 'e2e/web-app';

const NAV_LABELS = ['Routines', 'Flows', 'Runs', 'Calendar', 'Insights'];

async function expectPillOn(page: Page, label: string) {
  const nav = page.getByRole('navigation', { name: 'Main' });
  const item = await nav.getByRole('link', { name: label }).boundingBox();
  const parts = nav.locator('[data-slot="sliding-pill"] > *');
  const start = await parts.first().boundingBox();
  const end = await parts.last().boundingBox();
  if (!item || !start || !end) throw new Error('The dock shows no pill');
  expect(start.x).toBeCloseTo(item.x, 1);
  expect(end.x + end.width).toBeCloseTo(item.x + item.width, 1);
  expect(start.y).toBeCloseTo(item.y, 1);
  expect(start.height).toBeCloseTo(item.height, 1);
}

test('lists the pages in the main navigation, marks the current one and opens another', async ({
  page,
}) => {
  await page.goto('/calendar');

  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveText(NAV_LABELS);
  await expect(nav.getByRole('link', { name: 'Calendar' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Routines' })).not.toHaveAttribute('aria-current');

  await nav.getByRole('link', { name: 'Flows' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flows');
  await expect(nav.getByRole('link', { name: 'Flows' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Calendar' })).not.toHaveAttribute('aria-current');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('keeps every label in the navigation and opens the search from its button', async ({
    page,
  }) => {
    await page.goto('/runs');

    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const label of NAV_LABELS) {
      await expect(nav.getByText(label, { exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Search', exact: true }).tap();

    await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
  });
});

test('keeps the title of the page where it was when another page opens', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'triage-issues' });
  await page.goto('/routines');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Routines');
  const titleBox = await title.boundingBox();

  for (const label of ['Flows', 'Runs', 'Calendar', 'Insights']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: label }).click();
    await expect(title).toHaveText(label);
    expect(await title.boundingBox(), label).toMatchObject({ x: titleBox?.x, y: titleBox?.y });
  }
});

test('stretches the pill of the navigation on its way and lands it on the page that opens', async ({
  page,
}) => {
  await page.goto('/routines');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Routines');
  await expectPillOn(page, 'Routines');
  const nav = page.getByRole('navigation', { name: 'Main' });
  const middle = nav.locator('[data-slot="sliding-pill"] > *').nth(1);

  const moves = recordMoves(middle, { edges: ['left', 'right'] });
  await nav.getByRole('link', { name: 'Insights' }).click({ delay: 200 });

  const widths = (await moves)[0]?.map(place => {
    const [left = 0, right = 0] = place.split(' ').map(Number);
    return right - left;
  });
  const itemBox = await nav.getByRole('link', { name: 'Insights' }).boundingBox();
  expect(Math.max(...(widths ?? []))).toBeGreaterThan((itemBox?.width ?? Infinity) * 1.5);
  await expectPillOn(page, 'Insights');
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('moves the pill of the navigation at once', async ({ page }) => {
    await page.goto('/routines');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Routines');
    const nav = page.getByRole('navigation', { name: 'Main' });

    const moves = recordMoves(nav.locator('[data-slot="sliding-pill"] > *'), { edges: ['left'] });
    await nav.getByRole('link', { name: 'Insights' }).click();

    expect((await moves).map(places => places.length)).toEqual([2, 2, 2]);
    await expectPillOn(page, 'Insights');
  });
});
