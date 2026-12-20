import { expect, test } from 'e2e/web-app';

const NAV_LABELS = ['Routines', 'Flows', 'Runs', 'Calendar', 'Insights'];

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
