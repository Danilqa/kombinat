import { expect, test } from 'e2e/web-app';

test('the footer shows the copyright, the links, and the version, commit and date of the build, a line each', async ({
  page,
}) => {
  await page.goto('/');

  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('paragraph')).toHaveText([
    /^© \d{4} Kombinat$/,
    'Changelog · GitHub',
    /^v\d+\.\d+\.\d+\+sha-[\da-f]{7,} · Built \d{1,2} \w+ \d{4}$/,
  ]);
  await expect(footer.getByRole('link', { name: 'Kombinat' })).toHaveAttribute(
    'href',
    'https://kombinat.tech/',
  );
  await expect(footer.getByRole('link', { name: 'Changelog' })).toHaveAttribute(
    'href',
    'https://kombinat.tech/changelog',
  );
  await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/Danilqa/kombinat',
  );
});

test('stays below the screen while the page loads, so it does not show and then drop away', async ({
  page,
}) => {
  let answerRoutines = () => {};
  const routinesAnswered = new Promise<void>(resolve => {
    answerRoutines = resolve;
  });
  await page.route('**/api/routines', async route => {
    await routinesAnswered;
    await route.continue();
  });
  await page.goto('/routines');

  await expect(
    page.getByRole('main').getByRole('status').filter({ hasText: 'Loading' }),
  ).toBeAttached();
  await expect(page.getByRole('contentinfo')).not.toBeInViewport();
  answerRoutines();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Routines');
});
