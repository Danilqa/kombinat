import { expect, test } from 'e2e/web-app';

test('shares a run as Markdown with its secrets hidden, and copies its result alone', async ({
  page,
  context,
  kombinat,
  claude,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const token = `ghp_${'a1B2'.repeat(9)}`;
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    resultText: 'Fixed the **checkout** test.',
    events: [
      claude.init(),
      claude.text('The checkout test fails, running it alone.'),
      claude.toolUse('tool-1', 'Bash', { command: `GITHUB_TOKEN=${token} pnpm e2e checkout` }),
      claude.toolResult('tool-1', '1 passed'),
      claude.result(),
    ],
  });
  await page.goto(`/runs/fix-e2e-tests/${run.id}`);
  const share = page.getByRole('button', { name: 'Share' });

  await share.click();
  await page.getByRole('menuitem', { name: 'Copy result as Markdown' }).click();
  await expect(page.getByRole('tooltip')).toHaveText('Copied the result');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Fixed the **checkout** test.',
  );

  await share.click();
  await page.getByRole('menuitem', { name: 'Export the whole run…' }).click();
  const panel = page.getByRole('region', { name: 'Share this run' });
  await expect(panel).toBeFocused();
  const preview = panel.getByRole('region', { name: 'Markdown preview' });
  await expect(preview).toContainText(`# fix-e2e-tests · ${run.id}`);
  await expect(preview).toContainText('GITHUB_TOKEN=[hidden GitHub token] pnpm e2e checkout');
  await expect(panel).toContainText('Hid 1 secret: GitHub token');

  await panel.getByRole('button', { name: 'Tool calls' }).click();
  await expect(panel.getByRole('button', { name: 'Tool calls' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(preview).not.toContainText('pnpm e2e checkout');
  await expect(panel).toContainText('Checked for API keys and other secrets: none found');
  await panel.getByRole('button', { name: 'Copy Markdown' }).click();
  const markdown = await page.evaluate(() => navigator.clipboard.readText());
  expect(markdown).toContain('The checkout test fails, running it alone.');
  expect(markdown).not.toContain('Bash');

  const download = page.waitForEvent('download');
  await panel.getByRole('button', { name: 'Download .md' }).click();
  expect((await download).suggestedFilename()).toBe(`fix-e2e-tests-${run.id}.md`);

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(share).toBeFocused();
});
