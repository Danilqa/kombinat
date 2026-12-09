import { startedRunWithIdSchema } from 'domains/routine/schemas';
import { expect, test } from 'e2e/web-app';

test('logs the webhook calls of a routine with what each of them did', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({
    name: 'triage-issue',
    agent: 'command',
    command: 'cat',
    webhook: true,
    webhookGate:
      'printenv KOMBINAT_WEBHOOK_HEADERS | grep -q s3cret || { echo bad signature >&2; exit 1; }; grep -q create || exit 78',
  });
  const url = '/api/routines/triage-issue/webhook';
  const headers = { 'x-secret': 's3cret' };
  await page.request.post(url, { data: { action: 'create' } });
  await page.request.post(url, { headers, data: { action: 'update' } });
  const created = await page.request.post(url, { headers, data: { action: 'create' } });
  const { runId } = startedRunWithIdSchema.parse(await created.json());
  await page.goto('/routines/triage-issue');

  await page.getByRole('tab', { name: 'Webhooks 3' }).click();
  const calls = page.getByRole('list', { name: 'Webhook calls' }).getByRole('listitem');
  await expect(calls).toHaveText([
    /^200Started a run.* · 19 B\{"action":"create"\}$/,
    /^200Ignored by the gate.* · 19 B\{"action":"update"\}$/,
    /^401Rejected by the gate.* · 19 Bexited with 1: bad signature\{"action":"create"\}$/,
  ]);
  await calls.first().getByRole('link', { name: 'Started a run' }).click();
  await expect(page).toHaveURL(new RegExp(`/runs/triage-issue/${runId}$`));
  // The daemon is shared, and a run that starts after the next test's reset would stay starting there.
  await expect(page.getByRole('button', { name: /daemon status/ })).toHaveText(/0 of 3 running/, {
    timeout: 25_000,
  });
});
