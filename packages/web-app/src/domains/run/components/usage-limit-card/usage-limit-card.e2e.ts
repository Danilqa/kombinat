import { expect, test } from 'e2e/web-app';

test('a run that waits for a usage limit says when it continues and can continue now', async ({
  page,
  kombinat,
  claude,
  time,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const usageLimit = {
    limit: 'session',
    stoppedAt: time.minutesAgo(5),
    continuesAt: new Date(Date.now() + 47 * 60_000).toISOString(),
  } as const;
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    status: 'waiting',
    endedAt: null,
    exitCode: null,
    pid: process.pid,
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    usageLimit,
    events: [
      claude.init(),
      claude.text('The checkout test fails, running it alone.'),
      claude.result(true),
      { type: 'usage_limit_wait', ...usageLimit },
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);

  const card = page.getByRole('region', { name: /Waiting for Claude.s 5-hour limit to reset/ });
  await expect(page.getByRole('main').getByText('Waiting for limit')).toBeVisible();
  await expect(card).toContainText(/continues its session at (\d+ \w+, )?\d\d:\d\d, in 47 min\./);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  await expect(page.getByText('Paused at the 5-hour limit')).toBeVisible();
  await expect(page.getByText('Finished with error')).toBeHidden();

  const continueNow = card.getByRole('button', { name: 'Continue now' });
  const stop = card.getByRole('button', { name: 'Stop waiting' });
  const [idleContinue, idleStop] = [await continueNow.boundingBox(), await stop.boundingBox()];
  const continued = page.waitForResponse(response => response.url().endsWith('/wait/continue'));
  await continueNow.click();
  expect((await continued).status()).toBe(202);
  const continuing = card.getByRole('button', { name: 'Continuing…' });
  await expect(continuing).toBeVisible();
  expect(await continuing.boundingBox()).toEqual(idleContinue);
  expect(await stop.boundingBox()).toEqual(idleStop);
});

test('a waiting run past its reset says it continues once another run finishes', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    status: 'waiting',
    endedAt: null,
    exitCode: null,
    pid: process.pid,
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    usageLimit: {
      limit: 'session',
      stoppedAt: time.minutesAgo(300),
      continuesAt: time.minutesAgo(2),
    },
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);

  const card = page.getByRole('region', { name: 'Waiting for a free run slot' });
  await expect(card).toContainText('the 5-hour limit has reset');
  await expect(card.getByRole('button', { name: 'Continue now' })).toBeVisible();
});
