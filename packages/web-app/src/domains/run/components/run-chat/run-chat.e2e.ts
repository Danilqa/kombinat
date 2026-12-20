import { startedRunWithIdSchema } from 'domains/routine/schemas';
import { expect, recordMoves, test } from 'e2e/web-app';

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
  // The hint of an active run folds in under the field, so what is below glides.
  const growing = recordMoves(page.locator('form', { has: message }), { edges: ['bottom'] });
  await message.press('Enter');

  await expect(message).toHaveValue('');
  const [places] = await growing;
  expect(places?.length).toBeGreaterThan(3);
  await expect(page.getByText(/Open a PR with the fix$/)).toHaveText(
    ['You wrote: Open a PR with the fix', 'You asked: Open a PR with the fix'],
    { timeout: claude.replyTimeoutMs },
  );
  await expect(page.getByText('Finished', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Claude is replying')).toBeHidden();
  await expect(message).toHaveAttribute('placeholder', 'Message Claude');
});

test('shows a message as it is sent, and gives its text back when it cannot be sent', async ({
  page,
  kombinat,
  claude,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    events: [claude.init(), claude.text('The checkout test is flaky.'), claude.result()],
  });
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route(`**/api/runs/fix-e2e-tests/${run.id}/messages`, async route => {
    await isAnswered;
    await route.fulfill({
      status: 409,
      json: { error: 'fix-e2e-tests is running, send the message once it is done' },
    });
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  const message = page.getByRole('textbox', { name: 'Message' });
  await message.fill('Open a PR with the fix');
  await message.press('Enter');

  const sent = page.getByText('You wrote: Open a PR with the fix');
  await expect(sent).toBeVisible();
  await expect(message).toHaveValue('');
  answer();
  await expect(page.getByRole('alert')).toHaveText(
    'fix-e2e-tests is running, send the message once it is done',
  );
  await expect(sent).toBeHidden();
  await expect(message).toHaveValue('Open a PR with the fix');
});

test('keeps a message that is not sent yet while the Information tab is open', async ({
  page,
  kombinat,
  claude,
}) => {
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
  await message.fill('Open a PR with the fix');
  await page.getByRole('tab', { name: 'Information' }).click();
  await expect(message).toBeHidden();
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();

  await expect(message).toHaveValue('Open a PR with the fix');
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

test("finds text in a run's transcript, inside collapsed tool calls too", async ({
  page,
  kombinat,
  claude,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    events: [
      claude.text('The checkout test fails, running it alone.'),
      claude.toolUse('tool-1', 'Bash', { command: 'pnpm e2e' }),
      claude.toolResult('tool-1', 'Checkout passed'),
      claude.result(),
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  const searchButton = page.getByRole('button', { name: 'Search the transcript' });
  const search = page.getByRole('search');
  const matchCount = search.getByRole('status');
  const toolResult = page.getByRole('region', { name: 'Tool result' });

  await expect(search).toBeHidden();
  await searchButton.click();
  await expect(search.getByRole('textbox', { name: 'Search the transcript' })).toBeFocused();
  await page.keyboard.type('checkout');
  await expect(matchCount).toHaveText('1 of 2');
  await expect(toolResult).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(matchCount).toHaveText('2 of 2');
  await expect(toolResult).toHaveText('Checkout passed');
  await page.keyboard.press('Enter');
  await expect(matchCount).toHaveText('1 of 2');
  await search.getByRole('button', { name: 'Previous match' }).click();
  await expect(matchCount).toHaveText('2 of 2');

  await search.getByRole('textbox').fill('checkout failed');
  await expect(matchCount).toHaveText('No matches');

  await search.getByRole('textbox').press('Escape');
  await expect(search).toBeHidden();
  await expect(searchButton).toBeFocused();
  await searchButton.click();
  await expect(search.getByRole('textbox')).toHaveValue('');
});

test('opens only the tool call of the current match, one at a time', async ({
  page,
  kombinat,
  claude,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    events: [
      claude.toolUse('tool-1', 'Bash', { command: 'pnpm e2e checkout' }),
      claude.toolResult('tool-1', 'Checkout failed'),
      claude.toolUse('tool-2', 'Bash', { command: 'pnpm e2e cart' }),
      claude.toolResult('tool-2', 'Cart failed'),
      claude.result(),
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  await page.getByRole('button', { name: 'Search the transcript' }).click();
  await page.keyboard.type('failed');
  const matchCount = page.getByRole('search').getByRole('status');
  const toolResult = page.getByRole('region', { name: 'Tool result' });

  await expect(matchCount).toHaveText('1 of 2');
  await expect(toolResult).toHaveText(['Checkout failed']);
  await page.keyboard.press('Enter');
  await expect(matchCount).toHaveText('2 of 2');
  await expect(toolResult).toHaveText(['Checkout failed', 'Cart failed']);
});

test('scrolls a long tool result to the match', async ({ page, kombinat, claude }) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const lines = Array.from({ length: 300 }, (_, line) => `line ${line + 1}`);
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    events: [
      claude.toolUse('tool-1', 'Bash', { command: 'pnpm e2e' }),
      claude.toolResult('tool-1', [...lines, 'Checkout failed'].join('\n')),
      claude.result(),
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();
  await page.getByRole('button', { name: 'Search the transcript' }).click();
  await page.getByRole('search').getByRole('textbox').fill('checkout failed');
  const toolResult = page.getByRole('region', { name: 'Tool result' });

  await expect
    .poll(() =>
      toolResult.evaluate(box => {
        const [match] = CSS.highlights.get('search-match-current') ?? [];
        if (!(match instanceof Range)) return false;
        const boxRect = box.getBoundingClientRect();
        const matchRect = match.getBoundingClientRect();
        return matchRect.top >= boxRect.top && matchRect.bottom <= boxRect.bottom;
      }),
    )
    .toBe(true);
});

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
