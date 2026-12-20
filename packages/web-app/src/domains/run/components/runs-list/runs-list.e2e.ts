import { expect, readRowEdgePixels, test } from 'e2e/web-app';

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('shows the tokens each run used', async ({ page, kombinat, time }) => {
    kombinat.addRoutine({ name: 'night-agent-tasks' });
    kombinat.addRun({
      routine: 'night-agent-tasks',
      startedAt: time.minutesAgo(60),
      tokens: { input: 1000, output: 9000, cacheWrite: 90_000, cacheRead: 1_100_000 },
    });
    await page.goto('/routines/night-agent-tasks');

    await expect(page.getByRole('columnheader', { name: 'Tokens' })).toBeVisible();
    await expect(page.getByRole('row', { name: /1\.2M$/ })).toHaveCount(1);
  });
});

test('shows why older runs did not load at the end of the list, where they were due', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.route(/\/api\/runs\?.*cursor=/, route =>
    route.fulfill({ status: 500, json: { error: 'The older runs broke' } }),
  );
  await page.goto('/routines/inbox-triage');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');

  const error = page.getByRole('alert');
  await expect(async () => {
    await page.keyboard.press('End');
    await expect(error).toHaveText('The older runs broke', { timeout: 1000 });
  }).toPass();
  await page.keyboard.press('End');

  await expect(error).toBeInViewport();
});

test('shows the first runs at the height they keep from the first frame', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.addInitScript(() => {
    const frames: string[] = [];
    Object.assign(window, { tableFrames: frames });
    const sample = () => {
      const table = document.querySelector('[data-slot=table]');
      const list = table?.parentElement?.parentElement?.parentElement;
      if (table && list) {
        const rows = table.querySelectorAll('tbody tr[data-index]').length;
        frames.push(`${rows > 0 ? 'rows' : 'no rows'} in ${list.getBoundingClientRect().height}px`);
      }
      if (frames.length < 30) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto('/runs');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');
  const readFrames = () =>
    page.evaluate((): string[] => {
      const frames: unknown = Reflect.get(window, 'tableFrames');
      return Array.isArray(frames) ? frames.map(String) : [];
    });
  await expect.poll(readFrames).toHaveLength(30);

  const frames = await readFrames();
  expect(new Set(frames)).toEqual(new Set([frames.at(-1)]));
  expect(frames.at(-1)).toMatch(/^rows/);
});

test('makes room for a new run below the title, without scrolling the page', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  await page.goto('/routines/inbox-triage');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');
  const title = page.getByRole('heading', { level: 1 });
  const titleBox = await title.boundingBox();

  const run = kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(1) });

  await expect(page.getByRole('row', { name: run.id })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await title.boundingBox()).toEqual(titleBox);
});

test('keeps the runs in view still when a new run arrives above them', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  const runs = Array.from({ length: 60 }, (_, index) =>
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo((index + 1) * 5) }),
  );
  await page.goto('/routines/inbox-triage');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');
  await page.mouse.wheel(0, 1200);
  const row = page.getByRole('row', { name: runs[30]?.id ?? 'no run' });
  await expect(row).toBeInViewport();
  const rowTop = async () => (await row.boundingBox())?.y;
  await expect.poll(rowTop).toBe(await rowTop());
  const top = await rowTop();

  kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(1) });

  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '62');
  await expect.poll(rowTop).toBe(top);
});

test('fades the grey text of a row with its outline', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'inbox-triage' });
  const run = kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(5) });
  await page.goto('/runs');

  const timings = await page.getByRole('row', { name: run.id }).evaluate(row => {
    const timing = (element: Element, pseudo?: string) => {
      const style = getComputedStyle(element, pseudo);
      const properties = style.transitionProperty.split(', ');
      const durations = style.transitionDuration.split(', ');
      return Object.fromEntries(
        properties.map((name, index) => [name, durations[index % durations.length]]),
      );
    };
    const cells = [...row.querySelectorAll('td')];
    const id = row.querySelector('a[href*="/runs/"]');
    return {
      outline: timing(cells[0] ?? row, '::before')['opacity'],
      texts: [...cells.slice(1), ...(id ? [id] : [])]
        .filter(element => getComputedStyle(element).color !== 'rgb(236, 236, 238)')
        .map(element => timing(element)['color'] ?? 'none'),
    };
  });

  expect(timings.texts.length).toBeGreaterThan(1);
  expect(new Set(timings.texts)).toEqual(new Set([timings.outline]));
});

test('keeps a focused footer link in view instead of loading older runs above it', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage', schedule: '*/5 * * * *' });
  for (let index = 1; index <= 60; index++) {
    kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(index * 5) });
  }
  const olderRuns: string[] = [];
  page.on('request', request => {
    if (request.url().includes('cursor=')) olderRuns.push(request.url());
  });
  await page.goto('/routines/inbox-triage');
  await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '61');
  const link = page.getByRole('contentinfo').getByRole('link').last();

  await link.focus();

  await expect(link).toBeInViewport();
  await page.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await expect(link).toBeInViewport();
  expect(olderRuns).toEqual([]);
});

test('paints the outline of a hovered run across the whole row', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'inbox-triage' });
  kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(10) });
  const run = kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(20) });
  kombinat.addRun({ routine: 'inbox-triage', startedAt: time.minutesAgo(30) });
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/runs');
  const row = page.getByRole('row', { name: run.id });
  await expect(row).toBeVisible();
  const resting = await readRowEdgePixels(page, row);
  const box = await row.boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + 20);

  const checkIsOutlined = async () => {
    const hovered = await readRowEdgePixels(page, row);
    return hovered.every((pixel, index) => {
      const [left] = hovered;
      const rest = resting[index];
      return left !== undefined && rest !== undefined && pixel.equals(left) && !pixel.equals(rest);
    });
  };
  await expect.poll(checkIsOutlined).toBe(true);
});
