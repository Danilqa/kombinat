import { expect, test } from 'e2e/web-app';

const NEW_RUN_TIMEOUT_MS = 25_000;

test('finds a run by what it said and opens it', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'daily-digest' });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  kombinat.addRun({
    routine: 'daily-digest',
    startedAt: time.minutesAgo(90),
    resultText: 'Nothing new today',
  });
  const found = kombinat.addRun({
    routine: 'fix-e2e-tests',
    startedAt: time.minutesAgo(30),
    resultText: 'Opened PR #42 for the flaky checkout test',
  });
  await page.goto('/');

  await page.keyboard.press('ControlOrMeta+K');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('combobox').fill('flaky checkout');

  await expect(search.getByRole('option')).toHaveText([
    /^fix-e2e-tests.*Opened PR #42 for the flaky checkout test.*Succeeded$/,
  ]);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(found.id);
  await expect(search).toBeHidden();
});

test('opens from the Search button and finds routines and pages', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'triage-sentry', description: 'Sorts new Sentry issues' });
  kombinat.addRoutine({ name: 'daily-digest' });
  await page.goto('/runs');

  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  const input = search.getByRole('combobox');
  await input.fill('sentry');
  await expect(search.getByRole('option')).toHaveText([
    /^triage-sentry\s*Sorts new Sentry issues/,
    'Run triage-sentry now',
  ]);
  await input.fill('calendar');
  await expect(search.getByRole('option')).toHaveText(['Calendar']);
  await input.fill('nothing like this');
  await expect(search).toContainText('No results for “nothing like this”');
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();

  await page.keyboard.press('ControlOrMeta+K');
  await expect(input).toHaveValue('');
  await input.fill('sentry');
  await search.getByRole('option', { name: /^triage-sentry/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('triage-sentry');
});

test('runs a routine from the search', async ({ page, kombinat }) => {
  test.slow();
  kombinat.addRoutine({ name: 'say-hello', agent: 'command', command: 'echo Hello from Kombinat' });
  await page.goto('/');

  await page.keyboard.press('ControlOrMeta+K');
  await page.getByRole('combobox').fill('run say-hello');
  await page.getByRole('option', { name: 'Run say-hello now' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('say-hello');
  await expect(page.getByRole('row', { name: /Succeeded.*Manual/ })).toBeVisible({
    timeout: NEW_RUN_TIMEOUT_MS,
  });
});

test('shows why a routine that is already running did not start, and leaves the other actions enabled', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'write-release-notes' });
  kombinat.addRoutine({ name: 'write-changelog' });
  await page.route('**/api/events', route => route.abort());
  await page.goto('/runs');
  await expect(page.getByRole('heading', { name: 'Runs', level: 1 })).toBeVisible();

  await page.keyboard.press('ControlOrMeta+K');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('combobox').fill('run write');
  const releaseNotes = search.getByRole('option', {
    name: 'Run write-release-notes now',
    exact: true,
  });
  const changelog = search.getByRole('option', { name: 'Run write-changelog now', exact: true });
  await expect(releaseNotes).toBeVisible();
  kombinat.addRun({
    routine: 'write-release-notes',
    status: 'running',
    endedAt: null,
    exitCode: null,
    pid: process.pid,
  });
  await releaseNotes.click();

  await expect(search.getByRole('alert')).toHaveText('write-release-notes is already running');
  await expect(releaseNotes).toHaveAttribute('aria-disabled', 'false');
  await expect(changelog).toHaveAttribute('aria-disabled', 'false');
  await expect(search).toBeVisible();
});

test('gives the focus back to what had it once the search closes', async ({ page }) => {
  await page.goto('/runs');
  await expect(page.getByRole('heading', { name: 'Runs', level: 1 })).toBeVisible();
  const search = page.getByRole('dialog', { name: 'Search' });
  const searchButton = page.getByRole('button', { name: 'Search', exact: true });
  const flows = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Flows' });

  await searchButton.click();
  await expect(search).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();
  await expect(searchButton).toBeFocused();

  await flows.focus();
  await page.keyboard.press('ControlOrMeta+K');
  await expect(search).toBeVisible();
  await page.keyboard.press('ControlOrMeta+K');
  await expect(search).toBeHidden();
  await expect(flows).toBeFocused();

  await page.keyboard.press('ControlOrMeta+K');
  await search.getByRole('combobox').fill('calendar');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calendar');
  await expect(page.getByRole('main')).toBeFocused();
});

// Headless Chromium hides its scrollbars, and a Mac draws them over the page.
test('leaves the page, the header and the dock where they were while it is open, with scrollbars that take room', async ({
  playwright,
  daemon,
}) => {
  const browser = await playwright.chromium.launch({
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar'],
  });
  const page = await browser.newPage({ baseURL: daemon.url });
  await page.goto('/calendar');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calendar');
  // The open dialog hides the rest of the page from the accessibility tree.
  const parts = [
    page
      .getByRole('banner', { includeHidden: true })
      .getByRole('link', { name: 'Kombinat', includeHidden: true }),
    page.getByRole('heading', { level: 1, includeHidden: true }),
    page.getByRole('navigation', { name: 'Main', includeHidden: true }),
  ];
  const readLefts = () => Promise.all(parts.map(async part => (await part.boundingBox())?.x));
  const lefts = await readLefts();

  await page.keyboard.press('ControlOrMeta+K');

  const search = page.getByRole('dialog', { name: 'Search' });
  await expect(search).toBeVisible();
  expect(await readLefts()).toEqual(lefts);
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();
  expect(await readLefts()).toEqual(lefts);
  await browser.close();
});

test('dims the scrollbar room with the rest of the page, with scrollbars that take room', async ({
  playwright,
  daemon,
}) => {
  const browser = await playwright.chromium.launch({
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar'],
  });
  const page = await browser.newPage({ baseURL: daemon.url });
  await page.goto('/calendar');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calendar');
  const { width } = page.viewportSize() ?? { width: 0 };
  const pixelAt = (x: number) => page.screenshot({ clip: { x, y: 300, width: 1, height: 1 } });

  await page.keyboard.press('ControlOrMeta+K');

  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
  await page.evaluate(() =>
    Promise.all(
      [document.documentElement, document.querySelector('[data-slot="command-overlay"]')]
        .flatMap(element => element?.getAnimations() ?? [])
        .map(({ finished }) => finished),
    ),
  );
  expect(await pixelAt(width - 4)).toEqual(await pixelAt(width - 40));
  await browser.close();
});
