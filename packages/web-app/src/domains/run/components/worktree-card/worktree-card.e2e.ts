import { routineNameSchema } from 'domains/routine/ids';
import { createRunId } from 'domains/run/run-id';
import { expect, test } from 'e2e/web-app';

test('a run in its own worktree shows its branch and changes, and its worktree goes while the branch stays', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests', worktree: true });
  const id = createRunId();
  const worktree = kombinat.addWorktree({ routine: routineNameSchema.parse('fix-e2e-tests'), id });
  kombinat.addRun({ routine: 'fix-e2e-tests', id, worktree });

  await page.goto(`/runs/fix-e2e-tests/${id}`);

  const card = page.getByRole('region', { name: 'Ran in its own worktree' });
  await expect(card).toContainText(`${worktree.branch} from main`);
  await expect(card).toContainText(worktree.path);
  await expect(card.getByRole('list', { name: 'Changed files' })).toHaveText(
    'e2e/checkout.e2e.ts+2−1',
  );
  await expect(card).toContainText('1 file changed in 1 commit');
  const remove = card.getByRole('button', { name: 'Remove worktree' });
  const copy = card.getByRole('button', { name: 'Copy cd' });
  const [idleRemove, idleCopy] = [await remove.boundingBox(), await copy.boundingBox()];
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route('**/worktree/remove', async route => {
    await isAnswered;
    await route.continue();
  });
  await remove.click();
  const removing = card.getByRole('button', { name: 'Removing…' });
  await expect(removing).toBeVisible();
  expect(await removing.boundingBox()).toEqual(idleRemove);
  expect(await copy.boundingBox()).toEqual(idleCopy);
  answer();
  await expect(card.getByRole('button', { name: 'Worktree removed' })).toBeDisabled();
  await expect(card).toContainText('Worktree removed. The branch stays.');
  await expect(card.getByRole('button', { name: 'Copy git switch' })).toBeVisible();
  expect(kombinat.inspectWorktree(worktree)).toEqual({ hasFolder: false, hasBranch: true });
});

test('a worktree with changes that are not committed stays and says how to remove it', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'fix-e2e-tests', worktree: true });
  const id = createRunId();
  const worktree = kombinat.addWorktree({
    routine: routineNameSchema.parse('fix-e2e-tests'),
    id,
    uncommittedFile: 'notes.md',
  });
  kombinat.addRun({ routine: 'fix-e2e-tests', id, worktree });

  await page.goto(`/runs/fix-e2e-tests/${id}`);
  const card = page.getByRole('region', { name: 'Ran in its own worktree' });
  await card.getByRole('button', { name: 'Remove worktree' }).click();

  await expect(card.getByRole('alert')).toHaveText(
    `The worktree has changes that aren't committed. Commit them, or delete them with git worktree remove --force ${worktree.path}`,
  );
  await expect(card.getByRole('button', { name: 'Remove worktree' })).toBeEnabled();
  expect(kombinat.inspectWorktree(worktree)).toEqual({ hasFolder: true, hasBranch: true });
});
