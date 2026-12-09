import { expect, test } from 'e2e/web-app';

test("continues a run's session with a message and shows the reply", async ({
  page,
  kombinat,
  claude,
}) => {
  test.slow();
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    events: [claude.init(), claude.text('The checkout test is flaky.'), claude.result()],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  const message = page.getByRole('textbox', { name: 'Message' });
  await expect(message).toHaveAttribute('placeholder', 'Message Claude');
  await message.fill('Open a PR with the fix');
  await message.press('Enter');

  await expect(message).toHaveValue('');
  await expect(page.getByText(/Open a PR with the fix$/)).toHaveText(
    ['You wrote: Open a PR with the fix', 'You asked: Open a PR with the fix'],
    { timeout: claude.replyTimeoutMs },
  );
  await expect(page.getByText('Finished', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Claude is replying')).toBeHidden();
  await expect(message).toHaveAttribute('placeholder', 'Message Claude');
});

test('a run without an agent session cannot be continued', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'say-hello', agent: 'command', command: 'echo Hello' });
  const run = kombinat.addRun({
    routine: 'say-hello',
    agent: 'command',
    events: [{ type: 'output', text: 'Hello' }],
  });

  await page.goto(`/runs/say-hello/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();

  await expect(page.getByText('This run has no agent session to continue.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveCount(0);
});
