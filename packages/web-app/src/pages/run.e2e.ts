import { runsPageSchema } from 'domains/run/schemas';
import { expect, test } from 'e2e/web-app';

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
