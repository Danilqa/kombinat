import { expect, recordMoves, stopRecording, test } from 'e2e/web-app';

test('comes back to the same place in the transcript after a look at the information', async ({
  page,
  kombinat,
  claude,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    events: [
      ...Array.from({ length: 80 }, (_, step) => claude.text(`Step ${step + 1} of the fix`)),
      claude.result(),
    ],
  });
  const clickWhereItIs = async (tab: ReturnType<typeof page.getByRole>) => {
    const box = await tab.boundingBox();
    await page.mouse.click((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + 4);
  };
  // The scroll on the first frame that shows a tab, so a tab that lands and then jumps fails.
  const scrollWhenShown = (name: string) =>
    page.evaluate(
      shownName =>
        new Promise<number>(resolve => {
          const check = () => {
            const active = document.querySelector('[role=tab][data-state=active]');
            if (active?.textContent.startsWith(shownName)) resolve(window.scrollY);
            else requestAnimationFrame(check);
          };
          requestAnimationFrame(check);
        }),
      name,
    );
  await page.goto(`/runs/fix-e2e-tests/${run.id}?tab=transcript`);
  const step = page.getByText('Step 40 of the fix', { exact: true });
  await step.scrollIntoViewIfNeeded();
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(scrollY).toBeGreaterThan(500);

  const informationScroll = scrollWhenShown('Information');
  await clickWhereItIs(page.getByRole('tab', { name: 'Information' }));
  await expect(page.getByRole('tabpanel', { name: 'Information' })).toBeVisible();
  expect(await informationScroll).toBe(await page.evaluate(() => window.scrollY));
  const tabs = await page.getByRole('tablist').boundingBox();
  const panel = await page.getByRole('tabpanel', { name: 'Information' }).boundingBox();
  expect(panel?.y ?? 0).toBeGreaterThanOrEqual((tabs?.y ?? 0) + (tabs?.height ?? 0));
  const transcriptScroll = scrollWhenShown('Transcript');
  await clickWhereItIs(page.getByRole('tab', { name: /Transcript & chat/ }));

  expect(await transcriptScroll).toBe(scrollY);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
  await expect(step).toBeInViewport();
});

test('keeps the tabs still over a short information panel without a blank above the footer', async ({
  page,
  kombinat,
  claude,
}) => {
  await page.setViewportSize({ width: 1280, height: 980 });
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    events: [
      ...Array.from({ length: 80 }, (_, step) => claude.text(`Step ${step + 1} of the fix`)),
      claude.result(),
    ],
  });
  const information = page.getByRole('tabpanel', { name: 'Information' });
  const readGap = () =>
    information.evaluate(panel => {
      const footer = document.querySelector('footer');
      const content = panel.lastElementChild ?? panel;
      return (footer?.getBoundingClientRect().top ?? 0) - content.getBoundingClientRect().bottom;
    });
  const pressTab = async (name: string | RegExp) => {
    const box = await page.getByRole('tab', { name }).boundingBox();
    await page.mouse.click((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + 4);
  };
  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await expect(information).toBeVisible();
  const gap = await readGap();
  await pressTab(/Transcript & chat/);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight))
    .toBeGreaterThan(1500);
  await page.mouse.move(640, 600);
  // A wheel that comes before the page can scroll is lost.
  await expect(async () => {
    await page.mouse.wheel(0, 1500);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 1000 })
      .toBeGreaterThan(1000);
  }).toPass();
  const moves = recordMoves(page.getByRole('tablist'), { isUntilStopped: true });

  await pressTab('Information');

  await expect(information).toBeVisible();
  await stopRecording(page);
  expect(await moves).toEqual([[expect.any(String)]]);
  expect(await readGap()).toBe(gap);
});
