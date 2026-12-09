import { expect, test } from 'e2e/web-app';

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
