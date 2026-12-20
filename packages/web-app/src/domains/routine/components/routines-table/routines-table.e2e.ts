import { expect, readRowEdgePixels, test, type Page } from 'e2e/web-app';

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
          if (performance.now() - start < 1000) requestAnimationFrame(sample);
          else resolve(frames);
        };
        sample();
      }),
  );
  // The page runs evaluations in order, so this one returns once the sampling has started.
  await row.evaluate(() => undefined);
  await move();
  return sampling;
}

function listColumns(page: Page) {
  return page
    .getByRole('columnheader')
    .evaluateAll(heads =>
      heads.map(head => [head.getBoundingClientRect().left, head.getBoundingClientRect().width]),
    );
}

test('keeps every column where it was when a group filter changes the rows', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({
    name: 'review-retro-of-the-week',
    group: 'skill-loop',
    model: 'claude-opus-5-5',
    effort: 'high',
  });
  kombinat.addRoutine({ name: 'on-call', group: 'on-call', schedule: '*/5 * * * *' });
  kombinat.addRun({ routine: 'on-call', status: 'failed', startedAt: time.minutesAgo(3) });
  await page.goto('/');
  await expect(page.getByRole('row')).toHaveCount(3);
  const columns = await listColumns(page);

  await page.getByRole('button', { name: 'Group', exact: true }).click();
  await page.getByRole('menuitemradio', { name: /On call/ }).click();
  await expect(page.getByRole('row')).toHaveCount(2);

  expect(await listColumns(page)).toEqual(columns);
});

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
  await expect(page.getByRole('menu')).toBeVisible();
  await page.mouse.move(box.x + box.width / 2, 1);
  const closingMenu = await sampleOutline(row, () => page.keyboard.press('Escape'));

  for (const frames of [entering, leaving, closingMenu]) {
    expect(frames.some(frame => frame.isVisible)).toBe(true);
    expect(frames.filter(frame => frame.isVisible && frame.radius !== '8px')).toEqual([]);
  }
});

test('draws the outline of a row once, as wide as the row', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  await page.goto('/');
  const row = page.locator('tbody tr', { hasText: 'triage-sentry' });
  await expect(row).toBeVisible();

  const outline = await row.evaluate(element => ({
    rowWidth: element.getBoundingClientRect().width,
    widths: [...element.querySelectorAll('td')].map(cell => {
      const style = getComputedStyle(cell, '::before');
      return style.content === 'none' ? null : Number.parseFloat(style.width);
    }),
  }));

  const [first, ...rest] = outline.widths;
  expect(first).toBeCloseTo(outline.rowWidth, 0);
  expect(rest).toEqual(rest.map(() => null));
});

test('keeps every column where it was when runs queue up behind a running one', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'triage-issue', webhook: true });
  kombinat.addRoutine({ name: 'weekly-report', description: 'Sums up the week for the team' });
  kombinat.addRun({
    routine: 'triage-issue',
    status: 'running',
    startedAt: time.minutesAgo(10),
    endedAt: null,
    exitCode: null,
    pid: process.pid,
  });
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/');
  await expect(page.getByRole('row', { name: /^triage-issue/ })).toContainText('10 min. ago');
  const columns = await listColumns(page);

  kombinat.addQueuedWebhook({ routine: 'triage-issue', payload: '', minutesAgo: 2 });
  kombinat.addQueuedWebhook({ routine: 'triage-issue', payload: '', minutesAgo: 1 });

  await expect(page.getByRole('link', { name: '2 queued for triage-issue' })).toBeVisible();
  expect(await listColumns(page)).toEqual(columns);
});

test('paints the outline of a hovered routine across the whole row', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'triage-sentry' });
  kombinat.addRoutine({ name: 'say-hello' });
  kombinat.addRoutine({ name: 'weekly-report' });
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/');
  const row = page.getByRole('row', { name: /^say-hello/ });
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
