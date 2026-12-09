import { startedRunWithIdSchema } from 'domains/routine/schemas';
import { expect, test } from 'e2e/web-app';

test('tells a running run something, which it reads at its next step, and keeps one for after it', async ({
  page,
  kombinat,
  claude,
}) => {
  test.slow();
  kombinat.addRoutine({
    name: 'fix-flaky-tests',
    prompt: 'Wait for a message, then fix the tests.',
  });
  const response = await page.request.post('/api/routines/fix-flaky-tests/run');
  const { runId } = startedRunWithIdSchema.parse(await response.json());

  await page.goto(`/runs/fix-flaky-tests/${runId}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  const message = page.getByRole('textbox', { name: 'Message' });
  await expect(message).toHaveAttribute('placeholder', 'Tell Claude something while it works', {
    timeout: claude.replyTimeoutMs,
  });
  await expect(message).toHaveAccessibleDescription(
    'Claude reads it at its next step, without stopping the run.',
  );

  const afterRun = page.getByRole('button', { name: 'After this run ends' });
  await afterRun.click();
  await expect(afterRun).toHaveAttribute('aria-pressed', 'true');
  await expect(message).toHaveAccessibleDescription('Claude gets it once the run ends.');
  await message.fill('Open the PR as a draft');
  await message.press('Enter');
  await expect(page.getByText('Waits for the run to end')).toBeVisible();

  await afterRun.click();
  await message.fill('Fix only the avatar test');
  await message.press('Enter');
  await expect(message).toHaveValue('');
  await expect(page.getByText('Sent while it worked')).toBeVisible({
    timeout: claude.replyTimeoutMs,
  });
  await expect(page.getByText('Changing course: Fix only the avatar test')).toBeVisible();
  await expect(page.getByText('You asked: Open the PR as a draft')).toBeVisible({
    timeout: claude.replyTimeoutMs,
  });
  await expect(page.getByText('Waits for the run to end')).toBeHidden();
  await expect(message).toHaveAttribute('placeholder', 'Message Claude', {
    timeout: claude.replyTimeoutMs,
  });
  await kombinat.waitForStartedRuns();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('centers the send button in the message box', async ({ page, kombinat, claude }) => {
    kombinat.addRoutine({ name: 'fix-e2e-tests' });
    const run = kombinat.addRun({
      routine: 'fix-e2e-tests',
      sessionId: 'b5c1e2d4',
      resumeCommand: 'claude --resume b5c1e2d4',
      events: [claude.init(), claude.text('The checkout test is flaky.'), claude.result()],
    });

    await page.goto(`/runs/fix-e2e-tests/${run.id}`);
    await page.getByRole('tab', { name: /Transcript & chat/ }).click();

    const messageBox = await page.getByRole('textbox', { name: 'Message' }).boundingBox();
    const sendBox = await page.getByRole('button', { name: 'Send' }).boundingBox();
    const getMiddle = (box: typeof messageBox) => (box?.y ?? 0) + (box?.height ?? 0) / 2;
    expect(getMiddle(sendBox)).toBeCloseTo(getMiddle(messageBox), 0);
  });
});
