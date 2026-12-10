import { expect, test } from 'e2e/web-app';

test('shows when a run switched to a fallback model', async ({ page, kombinat, claude }) => {
  kombinat.addRoutine({
    name: 'fix-e2e-tests',
    model: 'claude-opus-5-5',
    fallbackModel: 'claude-sonnet-5-5',
  });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    model: 'claude-sonnet-5-5',
    events: [
      claude.init(),
      claude.modelFallback('claude-opus-5-5', 'claude-sonnet-5-5'),
      claude.text('The checkout test fails, running it alone.'),
      claude.result(),
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();

  await expect(page.getByText('Switched model')).toBeVisible();
  await expect(page.getByText('claude-opus-5-5 → claude-sonnet-5-5')).toBeVisible();
  await expect(page.getByText('because the model is overloaded')).toBeVisible();
});

test('shows the check and the before hook first and the after hook last', async ({
  page,
  kombinat,
  claude,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    events: [
      { type: 'check', command: 'gh pr list', exitCode: 0, output: 'Waiting for review: 1' },
      { type: 'before_hook', command: 'git pull', exitCode: 0, output: 'Already up to date.' },
      claude.init(),
      claude.result(),
      { type: 'after_hook', command: 'notify-slack', exitCode: 0, output: 'Posted to #routines' },
    ],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  await page.getByRole('tab', { name: /Transcript & chat/ }).click();

  await expect(page.getByText(/^(Check|Before hook|Finished|After hook)$/)).toHaveText([
    'Check',
    'Before hook',
    'Finished',
    'After hook',
  ]);
  await expect(page.getByRole('region', { name: 'Hook output' })).toHaveText([
    'Waiting for review: 1',
    'Already up to date.',
    'Posted to #routines',
  ]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('wraps a long tool name instead of scrolling the page sideways', async ({
    page,
    kombinat,
    claude,
  }) => {
    const toolName = 'mcp__claude_ai_Linear__create_attachment_from_upload';
    kombinat.addRoutine({ name: 'attach-demo' });
    const run = kombinat.addRun({
      routine: 'attach-demo',
      events: [
        claude.init(),
        claude.toolUse('tool-1', toolName, { issue: 'KOM-1' }),
        claude.toolResult('tool-1', 'Attached'),
        claude.result(),
      ],
    });

    await page.goto(`/runs/attach-demo/${run.id}`);
    await page.getByRole('tab', { name: /Transcript & chat/ }).click();

    await expect(page.getByRole('button', { name: new RegExp(`^${toolName}`) })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
