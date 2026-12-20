import { expect, test } from 'e2e/web-app';

const NOTES = [
  "## Filed, don't file again",
  '',
  '- #512 the date picker overflows the screen on phones',
  '- #513 the Save button has 2.9:1 contrast in dark mode',
].join('\n');

test('shows the notes a run left and lets you edit, clear and restore them', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'design-ux-issues', memory: true });
  const run = kombinat.addRun({ routine: 'design-ux-issues', startedAt: time.minutesAgo(70) });
  kombinat.addMemory('design-ux-issues', NOTES, {
    at: time.minutesAgo(60),
    by: 'run',
    runId: run.id,
    added: 2,
    removed: 1,
  });
  await page.goto('/routines/design-ux-issues');

  await page.getByRole('tab', { name: 'Memory' }).click();
  await expect(page.getByRole('heading', { name: "Filed, don't file again" })).toBeVisible();
  await expect(
    page.getByText(/^Updated by the last run 1 hr\. ago.* · \+2 −1 lines$/),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'the last run' })).toHaveAttribute(
    'href',
    `/runs/design-ux-issues/${run.id}`,
  );

  await page.getByRole('button', { name: 'Edit' }).click();
  const notes = page.getByRole('textbox', { name: 'Notes' });
  await expect(notes).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(notes).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused();

  await page.getByRole('button', { name: 'Edit' }).click();
  await notes.pressSequentially("\n- Don't report the beta banner, it's on purpose");
  await notes.press('ControlOrMeta+Enter');
  await expect(page.getByText("Don't report the beta banner, it's on purpose")).toBeVisible();
  await expect(page.getByText(/Updated by you .* · \+1 −0 lines/)).toBeVisible();
  expect(kombinat.readMemory('design-ux-issues')).toBe(
    `${NOTES}\n- Don't report the beta banner, it's on purpose\n`,
  );

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByText('No notes yet. The next run starts them.')).toBeVisible();
  await expect(page.getByText(/^Cleared by you/)).toBeVisible();
  expect(kombinat.readMemory('design-ux-issues')).toBeNull();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: "Filed, don't file again" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
});

test('keeps Save and Cancel in place while the notes save', async ({ page, kombinat, time }) => {
  kombinat.addRoutine({ name: 'design-ux-issues', memory: true });
  kombinat.addMemory('design-ux-issues', NOTES, {
    at: time.minutesAgo(60),
    by: 'user',
    runId: null,
    added: null,
    removed: null,
  });
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route('**/api/routines/design-ux-issues/memory', async route => {
    if (route.request().method() !== 'GET') await isAnswered;
    await route.continue();
  });
  await page.goto('/routines/design-ux-issues?tab=memory');

  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('textbox', { name: 'Notes' }).pressSequentially('\n- One more');
  const save = page.getByRole('button', { name: 'Save' });
  const cancel = page.getByRole('button', { name: 'Cancel' });
  const [idleSave, idleCancel] = [await save.boundingBox(), await cancel.boundingBox()];
  await save.click();

  const saving = page.getByRole('button', { name: 'Saving…' });
  await expect(saving).toBeVisible();
  expect(await saving.boundingBox()).toEqual(idleSave);
  expect(await cancel.boundingBox()).toEqual(idleCancel);
  answer();
  await expect(page.getByText('One more')).toBeVisible();
});
