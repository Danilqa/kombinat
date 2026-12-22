import { runsPageSchema } from 'domains/run/schemas';
import { expect, recordMoves, test, type Kombinat } from 'e2e/web-app';

test("shows a run's result, transcript and how to resume it", async ({
  page,
  kombinat,
  claude,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    resultText: 'Fixed the **checkout** test.',
    events: [
      claude.init(),
      claude.text('The checkout test fails, running it alone.'),
      claude.toolUse('tool-1', 'Bash', { command: 'pnpm e2e checkout' }),
      claude.toolResult('tool-1', '1 passed'),
      claude.result(),
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);

  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - heading "${run.id}" [level=1]
    - text: Succeeded
    - tablist:
      - tab "Information" [selected]
      - tab "Transcript & chat 5"
    - tabpanel "Information":
      - term: Resume command
      - definition: claude --resume b5c1e2d4
      - text: Result
      - paragraph:
        - text: Fixed the
        - strong: checkout
        - text: test.
  `);
  await page.getByRole('tab', { name: 'Transcript & chat 5' }).click();
  await expect(page).toHaveURL(new RegExp(`/runs/fix-e2e-tests/${run.id}\\?tab=transcript$`));
  await expect(page.getByText('Session started')).toBeVisible();
  await expect(page.getByText('The checkout test fails, running it alone.')).toBeVisible();
  await page.getByRole('button', { name: 'Bash pnpm e2e checkout' }).click();
  await expect(page.getByRole('region', { name: 'Tool input' })).toContainText('pnpm e2e checkout');
  await expect(page.getByRole('region', { name: 'Tool result' })).toHaveText('1 passed');
  await expect(page.getByText('Finished', { exact: true })).toBeVisible();
});

test('shows why a run failed', async ({ page, kombinat, claude }) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    status: 'failed',
    exitCode: 1,
    error: 'Reached the budget of $2.00',
    events: [
      claude.toolUse('tool-1', 'Bash', { command: 'pnpm e2e' }),
      claude.toolResult('tool-1', 'Command timed out', true),
      claude.result(true),
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);

  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - heading "${run.id}" [level=1]
    - text: Failed
  `);
  await expect(page.getByRole('region', { name: 'Run error' })).toHaveText(
    'Reached the budget of $2.00',
  );
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  await page.getByRole('button', { name: 'Bash pnpm e2e Failed' }).click();
  await expect(page.getByRole('region', { name: 'Tool error' })).toHaveText('Command timed out');
  await expect(page.getByText('Finished with error')).toBeVisible();
});

test('a webhook of the same conversation continues the run that the first one started', async ({
  page,
  kombinat,
  claude,
}) => {
  test.slow();
  kombinat.addRoutine({
    name: 'answer-issue',
    webhook: true,
    webhookGate: `printf '{"conversation":"issue-1","message":"%s"}' "$(cat)"; exit 79`,
  });
  const url = '/api/routines/answer-issue/webhook';

  const readRuns = async () => {
    const response = await page.request.get('/api/runs?routine=answer-issue');
    return runsPageSchema.parse(await response.json()).runs;
  };

  await page.request.post(url, { data: 'Find the bug' });
  await expect
    .poll(async () => (await readRuns()).map(run => run.status), { timeout: claude.replyTimeoutMs })
    .toEqual(['succeeded']);
  const runId = (await readRuns())[0]?.id;
  const continued = await page.request.post(url, { data: 'Open a PR with the fix' });
  expect(await continued.json()).toEqual({ ok: true, runId });

  await page.goto(`/runs/answer-issue/${runId}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  await expect(page.getByText('From a webhook')).toBeVisible();
  await expect(page.getByText('You asked: Open a PR with the fix')).toBeVisible({
    timeout: claude.replyTimeoutMs,
  });
  await expect(page.getByText('You wrote: Open a PR with the fix')).toHaveCount(0);
});

type RunChange = Omit<Parameters<Kombinat['addRun']>[0], 'routine'>;

test('folds the cards that come and go and the share panel, so the tabs below glide', async ({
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
  const retry = {
    attempt: 2,
    attempts: 3,
    error: 'API Error: Stream idle timeout',
    stoppedAt: time.minutesAgo(1),
    continuesAt: new Date(Date.now() + 4 * 60_000).toISOString(),
    continuesSession: true,
  };
  const active = { endedAt: null, exitCode: null, pid: process.pid, sessionId: 'b5c1e2d4' };
  const events = [claude.init(), claude.text('The checkout test fails.'), claude.result(true)];
  const run = kombinat.addRun({ routine: 'fix-e2e-tests', status: 'running', ...active, events });
  const update = (change: RunChange) =>
    kombinat.addRun({
      routine: 'fix-e2e-tests',
      id: run.id,
      startedAt: run.startedAt,
      events,
      ...change,
    });
  // A change that comes before the page follows them shows only at the next poll.
  const changes = page.waitForResponse('**/api/events');
  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  const tabs = page.getByRole('tablist');
  await expect(tabs).toBeVisible();
  await changes;

  const steps: RunChange[] = [
    { status: 'waiting', ...active, usageLimit },
    { status: 'running', ...active },
    { status: 'retrying', ...active, retry },
    { status: 'running', ...active, retry },
    { status: 'succeeded', blockedActions: [{ tool: 'Bash', preview: 'git push', rules: [] }] },
    { status: 'succeeded' },
  ];
  const countPlaces = async (moves: Promise<string[][]>) => (await moves)[0]?.length;
  for (const step of steps) {
    const moves = recordMoves(tabs);
    update(step);
    expect(await countPlaces(moves), step.status).toBeGreaterThan(3);
  }

  const opening = recordMoves(tabs);
  await page.getByRole('button', { name: 'Share' }).click();
  await page.getByRole('menuitem', { name: 'Export the whole run…' }).click();
  expect(await countPlaces(opening)).toBeGreaterThan(3);
  const closing = recordMoves(tabs);
  await page.getByRole('button', { name: 'Close' }).click();
  expect(await countPlaces(closing)).toBeGreaterThan(3);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('drops the share panel once it is closed', async ({ page, kombinat }) => {
    kombinat.addRoutine({ name: 'fix-e2e-tests' });
    const run = kombinat.addRun({ routine: 'fix-e2e-tests' });
    await page.goto(`/runs/fix-e2e-tests/${run.id}`);
    await page.getByRole('button', { name: 'Share' }).click();
    await page.getByRole('menuitem', { name: 'Export the whole run…' }).click();
    const download = page.getByRole('button', { name: 'Download HTML', includeHidden: true });
    await expect(download).toBeVisible();

    await page.getByRole('button', { name: 'Close' }).click();

    await expect(download).toHaveCount(0);
  });
});
