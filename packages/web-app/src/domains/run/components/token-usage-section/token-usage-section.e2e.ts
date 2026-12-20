import { expect, test } from 'e2e/web-app';

test('shows the tokens each routine used in the last 7 days once the view options turn them on', async ({
  page,
  kombinat,
  time,
}) => {
  const tokens = (scale: number) => ({
    input: 1000 * scale,
    output: 9000 * scale,
    cacheWrite: 90_000 * scale,
    cacheRead: 900_000 * scale,
  });
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRoutine({ name: 'release-notes' });
  kombinat.addRoutine({ name: 'disk-cleanup', agent: 'command', command: 'echo done' });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(60),
    tokens: tokens(2),
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(90),
    tokens: tokens(1),
  });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(8 * 24 * 60),
    tokens: tokens(5),
  });
  kombinat.addRun({ routine: 'release-notes', startedAt: time.minutesAgo(30), tokens: tokens(1) });
  kombinat.addRun({ routine: 'disk-cleanup', startedAt: time.minutesAgo(30) });
  await page.goto('/');

  await expect(page.getByRole('row', { name: /release-notes/ })).not.toContainText('tokens');
  await page.getByRole('button', { name: 'View options' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Token usage' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('row', { name: /release-notes/ })).toContainText(
    '1M tokens in 7 days',
  );
  await expect(page.getByRole('row', { name: /disk-cleanup/ })).not.toContainText('tokens');
  await page.getByRole('link', { name: 'night-agent-tasks' }).click();

  const usage = page.locator('section', { hasText: 'Tokens, last 7 days' });
  const toggle = usage.getByRole('button', { name: 'Tokens, last 7 days' });
  await expect(usage).toContainText('3M in 2 runs');
  await expect(usage.getByRole('list', { name: 'Tokens per day' })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(usage).toContainText('Used3M2 runs');
  await expect(usage).toContainText('Per run1.5Mon average');
  await expect(usage).toContainText('Share75%of all routines');
  await expect(usage).toContainText('Input3KOutput27KCache write270KCache read2.7M');
  await expect(page.getByRole('row', { name: /2M$/ })).toHaveCount(1);

  await page.reload();
  await expect(usage.getByRole('list', { name: 'Tokens per day' })).toBeVisible();
  await toggle.click();
  await expect(usage).toContainText('3M in 2 runs');
  await expect(usage.getByRole('list', { name: 'Tokens per day' })).toBeHidden();
});

test('folds the chart open and shut, moving what is below with it', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'night-agent-tasks' });
  kombinat.addRun({
    routine: 'night-agent-tasks',
    startedAt: time.minutesAgo(60),
    tokens: { input: 1000, output: 9000, cacheWrite: 90_000, cacheRead: 900_000 },
  });
  await page.goto('/routines/night-agent-tasks');
  const toggle = page.getByRole('button', { name: 'Tokens, last 7 days' });
  const tabs = page.getByRole('tablist');
  const readTabsTop = () =>
    tabs.evaluate(
      list =>
        new Promise<number>(resolve =>
          requestAnimationFrame(() => resolve(list.getBoundingClientRect().top)),
        ),
    );
  const shut = await readTabsTop();

  await toggle.click();
  const opening = await readTabsTop();
  await expect(async () => expect(await readTabsTop()).toBeGreaterThan(opening)).toPass();
  await expect(async () => {
    const top = await readTabsTop();
    expect(await readTabsTop()).toBe(top);
  }).toPass();
  await toggle.click();
  const closing = await readTabsTop();

  expect(closing).toBeGreaterThan(shut);
  await expect(async () => expect(await readTabsTop()).toBe(shut)).toPass();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("shows a day's tokens when you tap its bar", async ({ page, kombinat, time }) => {
    kombinat.addRoutine({ name: 'night-agent-tasks' });
    kombinat.addRun({
      routine: 'night-agent-tasks',
      startedAt: time.minutesAgo(1),
      tokens: { input: 1000, output: 9000, cacheWrite: 90_000, cacheRead: 900_000 },
    });
    await page.goto('/routines/night-agent-tasks');
    await page.getByRole('button', { name: 'Tokens, last 7 days' }).tap();

    const bar = page.getByRole('img', { name: /: 1M tokens$/ });
    // A tap's focus opens Radix's tooltip and its click closes it. Check it after the click.
    const clicked = bar.evaluate(
      element => new Promise(resolve => element.addEventListener('click', resolve, { once: true })),
    );
    await bar.tap();
    await clicked;
    await expect(bar).toHaveAttribute('data-state', /open/);
    await expect(page.getByRole('tooltip')).toContainText('1M tokens');
    await page.getByRole('heading', { level: 1 }).tap();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  });
});
