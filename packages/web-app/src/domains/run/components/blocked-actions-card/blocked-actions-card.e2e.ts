import { expect, test } from 'e2e/web-app';

test('a run blocked from actions lists them with their rules and continues with them allowed', async ({
  page,
  context,
  kombinat,
  claude,
}) => {
  test.slow();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  kombinat.addRoutine({ name: 'fix-e2e-tests' });
  const run = kombinat.addRun({
    routine: 'fix-e2e-tests',
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    resultText: 'Fixed the checkout test on a branch.',
    blockedActions: [
      { tool: 'Bash', preview: 'git push -u origin fix/checkout', rules: ['Bash(git push *)'] },
      { tool: 'Bash', preview: 'gh pr create --fill', rules: ['Bash(gh pr create *)'] },
    ],
    events: [claude.init(), claude.result()],
  });

  await page.goto(`/runs/fix-e2e-tests/${run.id}`);

  await expect(page.getByRole('main').getByText('2 blocked')).toBeVisible();
  const card = page.getByRole('region', { name: '2 actions were blocked' });
  await expect(card).toContainText(
    'Nobody was there to approve them, and Claude went on without them. The run still counts as succeeded.',
  );
  await expect(card.getByRole('listitem')).toHaveText([
    'Bashgit push -u origin fix/checkoutBash(git push *)',
    'Bashgh pr create --fillBash(gh pr create *)',
  ]);
  await expect(card).toContainText('/repo/.claude/settings.json');
  const copyRules = card.getByRole('button', { name: 'Copy all rules' });
  const allow = card.getByRole('button', { name: 'Allow and continue' });
  const [idleCopy, idleAllow] = [await copyRules.boundingBox(), await allow.boundingBox()];
  await copyRules.click();
  await expect(card.getByRole('status')).toHaveText('Copied');
  expect(await copyRules.boundingBox()).toEqual(idleCopy);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    '"Bash(git push *)",\n"Bash(gh pr create *)"',
  );

  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route('**/blocked/allow', async route => {
    await isAnswered;
    await route.continue();
  });
  await allow.click();

  const continuing = card.getByRole('button', { name: 'Continuing…' });
  await expect(continuing).toBeVisible();
  expect(await continuing.boundingBox()).toEqual(idleAllow);
  expect(await copyRules.boundingBox()).toEqual(idleCopy);
  answer();
  await expect(card).toBeHidden({ timeout: claude.replyTimeoutMs });
  await expect(page).toHaveURL(/\?tab=transcript$/);
  await expect(page.getByRole('main').getByText('2 blocked')).toBeHidden();
  await expect(
    page.getByText('You asked: These are allowed now: Bash(git push *), Bash(gh pr create *).', {
      exact: false,
    }),
  ).toBeVisible({ timeout: claude.replyTimeoutMs });
});

test('a run whose allowed reply fails offers to allow its blocked actions again', async ({
  page,
  kombinat,
  claude,
}) => {
  test.slow();
  // A routine that switched agents can no longer continue the run's Claude session.
  kombinat.addRoutine({ name: 'switched', agent: 'command', command: 'echo Hello' });
  const run = kombinat.addRun({
    routine: 'switched',
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    blockedActions: [{ tool: 'Bash', preview: 'git push', rules: ['Bash(git push *)'] }],
    events: [claude.init(), claude.result()],
  });

  await page.goto(`/runs/switched/${run.id}`);
  const card = page.getByRole('region', { name: '1 action was blocked' });
  await card.getByRole('button', { name: 'Allow and continue' }).click();

  await expect(page.getByText('This claude run has no session to continue')).toBeVisible({
    timeout: claude.replyTimeoutMs,
  });
  await expect(card.getByRole('button', { name: 'Allow and continue' })).not.toHaveAttribute(
    'aria-disabled',
  );
  await expect(card.getByRole('listitem')).toHaveText(['Bashgit pushBash(git push *)']);
  await expect(page.getByRole('main').getByText('1 blocked')).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('centers the icon of the blocked actions card on its title', async ({ page, kombinat }) => {
    kombinat.addRoutine({ name: 'fix-e2e-tests' });
    const run = kombinat.addRun({
      routine: 'fix-e2e-tests',
      blockedActions: [{ tool: 'Bash', preview: 'git push', rules: ['Bash(git push *)'] }],
    });

    await page.goto(`/runs/fix-e2e-tests/${run.id}`);

    const title = page.getByRole('heading', { name: '1 action was blocked' });
    const titleBox = await title.boundingBox();
    const iconBox = await title.locator('svg').boundingBox();
    const getMiddle = (box: typeof titleBox) => (box?.y ?? 0) + (box?.height ?? 0) / 2;
    expect(getMiddle(iconBox)).toBeCloseTo(getMiddle(titleBox), 0);
  });
});
