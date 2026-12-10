import { runsPageSchema } from 'domains/run/schemas';
import { expect, test } from 'e2e/web-app';
import type { Kombinat, Page } from 'e2e/web-app';

const RESULT = '## Export the calendar as iCal\n\nThree teams asked for a feed of their routines.';

async function readRuns(page: Page, routine: string) {
  const response = await page.request.get(`/api/runs?routine=${routine}`);
  return runsPageSchema.parse(await response.json()).runs;
}

function addProductFlow(kombinat: Kombinat) {
  kombinat.addRoutine({
    name: 'product-discovery',
    description: 'Proposes the next feature to build',
    schedule: '0 9 * * 1-5',
  });
  kombinat.addRoutine({
    name: 'product-engineer',
    description: 'Builds the approved feature',
    startsAfter: 'product-discovery',
    approval: true,
    agent: 'command',
    command: 'cat',
  });
  kombinat.addRoutine({ name: 'tech-lead', startsAfter: 'product-engineer' });
}

test('lists the flows with their steps and opens one as its trigger and steps', async ({
  page,
  kombinat,
}) => {
  addProductFlow(kombinat);
  kombinat.addRoutine({ name: 'collect' });
  kombinat.addRoutine({ name: 'report', startsAfter: 'collect' });
  const reviewed = kombinat.addRun({
    routine: 'product-discovery',
    resultText: RESULT,
    sessionId: 'session-1',
    resumeCommand: 'claude --resume session-1',
  });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.goto('/flows');

  const flows = page.getByRole('list', { name: 'Flows' });
  await expect(flows.getByRole('link', { name: /^collect/ })).toHaveText(
    /^collectNo runs yetcollect → report$/,
  );
  const productFlow = flows.getByRole('link', { name: /^product-discovery/ });
  await expect(productFlow).toHaveText(
    /^product-discovery1 waiting for youproduct-discovery → Your approval → product-engineer → tech-lead$/,
  );
  await productFlow.click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('product-discovery');
  const flow = page.getByRole('main');
  await expect(flow).toContainText('Weekdays at 09:00Starts product-discovery');
  await expect(flow.getByRole('list', { name: 'Steps of product-discovery' })).toMatchAriaSnapshot(`
    - listitem:
      - link /^product-discovery Proposes the next feature to build Succeeded/
    - listitem:
      - text: /Your approval You approve what product-discovery found before product-engineer starts 1 waiting/
      - list:
        - listitem:
          - link "product-discovery"
          - heading "Export the calendar as iCal"
          - paragraph: Three teams asked for a feed of their routines.
          - textbox "Note for product-engineer"
          - button "Approve"
          - button "Ask for changes" [disabled]
          - button "Decline"
    - listitem:
      - link /^product-engineer Builds the approved feature No runs yet$/
    - listitem:
      - link /^tech-lead Starts when product-engineer succeeds No runs yet$/
  `);
  await flow.getByRole('textbox', { name: 'Note for product-engineer' }).fill('Drop the auth part');
  await expect(flow.getByRole('button', { name: 'Ask for changes' })).toBeEnabled();
  const inbox = page.getByRole('banner').getByRole('button', { name: /Inbox/ });
  await expect(inbox).toHaveAccessibleName('Inbox 1 unread');
  await inbox.click();
  await expect(
    page.getByRole('dialog', { name: 'Inbox' }).getByRole('link', { name: /^product-discovery/ }),
  ).toHaveAttribute('href', '/flows/product-discovery');
});

test('a flow run shows each step of one execution and switches to another', async ({
  page,
  kombinat,
  time,
}) => {
  addProductFlow(kombinat);
  const approved = kombinat.addRun({
    routine: 'product-discovery',
    resultText: 'Proposal: an iCal feed',
    startedAt: time.minutesAgo(300),
  });
  const built = kombinat.addRun({
    routine: 'product-engineer',
    agent: 'command',
    trigger: 'chain',
    resultText: 'Opened pull request 241',
    startedAt: time.minutesAgo(290),
    startedAfter: { routine: approved.routine, id: approved.id },
    flowRun: { routine: approved.routine, id: approved.id },
  });
  kombinat.addRun({
    routine: 'tech-lead',
    trigger: 'chain',
    status: 'failed',
    error: 'gh: authentication failed',
    startedAt: time.minutesAgo(280),
  });
  kombinat.addApproval({
    nextRoutine: 'product-engineer',
    reviewedRun: approved,
    status: 'approved',
    decidedAt: time.minutesAgo(292),
    note: 'Keep it read-only',
    startedRunId: built.id,
  });
  const declined = kombinat.addRun({
    routine: 'product-discovery',
    resultText: 'Proposal: a light theme',
    startedAt: time.minutesAgo(100),
  });
  kombinat.addApproval({
    nextRoutine: 'product-engineer',
    reviewedRun: declined,
    status: 'declined',
    decidedAt: time.minutesAgo(90),
  });
  await page.goto(`/flows/product-discovery/runs/product-discovery/${approved.id}`);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Proposal: an iCal feed');
  const steps = page.getByRole('list', { name: 'Steps of this flow run' });
  await expect(steps.getByRole('link', { name: /^product-discovery .*Succeeded/ })).toBeVisible();
  await expect(steps).toContainText('Approved');
  await expect(steps).toContainText('Keep it read-only');
  await expect(steps.getByRole('link', { name: /^product-engineer .*Succeeded/ })).toBeVisible();
  await expect(
    steps.getByRole('link', { name: /^tech-lead gh: authentication failed Failed/ }),
  ).toBeVisible();

  const flowRuns = page.getByRole('list', { name: 'Flow runs' });
  await expect(flowRuns.getByRole('link', { name: /Proposal: an iCal feed/ })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await flowRuns.getByRole('link', { name: /Proposal: a light theme/ }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Proposal: a light theme');
  await expect(steps).toContainText('Declined');
  await expect(steps).toMatchAriaSnapshot(`
    - listitem: /^product-engineer Not reached$/
    - listitem: /^tech-lead Not reached$/
  `);

  await page.goto(`/runs/product-engineer/${built.id}`);
  await expect(page.getByRole('link', { name: `product-discovery/${approved.id}` })).toHaveCount(2);
});

test('approving with a note starts the routine that waited with the result and the note', async ({
  page,
  kombinat,
}) => {
  addProductFlow(kombinat);
  const reviewed = kombinat.addRun({ routine: 'product-discovery', resultText: RESULT });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.goto('/flows/product-discovery');

  const flow = page.getByRole('main');
  await flow.getByRole('textbox', { name: 'Note for product-engineer' }).fill('Keep it read-only');
  await flow.getByRole('button', { name: 'Approve' }).click();

  await expect(flow.getByRole('textbox', { name: 'Note for product-engineer' })).toBeHidden();
  await expect(flow.getByText('1 waiting')).toBeHidden();
  await expect
    .poll(async () => (await readRuns(page, 'product-engineer')).map(run => run.status), {
      timeout: 20_000,
    })
    .toEqual(['succeeded']);
  const [run] = await readRuns(page, 'product-engineer');
  await page.goto(`/runs/product-engineer/${run?.id}`);
  const main = page.getByRole('main');
  await expect(main).toContainText('Three teams asked for a feed of their routines.');
  await expect(main).toContainText('Keep it read-only');
});

test('declining drops the approval and starts nothing', async ({ page, kombinat }) => {
  addProductFlow(kombinat);
  const reviewed = kombinat.addRun({ routine: 'product-discovery', resultText: RESULT });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.goto('/flows/product-discovery');

  const flow = page.getByRole('main');
  await flow.getByRole('button', { name: 'Decline' }).click();

  await expect(flow.getByRole('button', { name: 'Approve' })).toBeHidden();
  await expect(flow.getByText('1 waiting')).toBeHidden();
  for (let check = 0; check < 4; check += 1) {
    await page.waitForTimeout(500);
    expect(await readRuns(page, 'product-engineer')).toEqual([]);
  }
  await expect(flow.getByRole('link', { name: /^product-engineer .*No runs yet$/ })).toBeVisible();
});

test('asking for changes sends the note to the reviewed run and puts its answer under review', async ({
  page,
  kombinat,
  claude,
}) => {
  test.slow();
  addProductFlow(kombinat);
  const reviewed = kombinat.addRun({
    routine: 'product-discovery',
    resultText: RESULT,
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    events: [claude.init(), claude.text(RESULT), claude.result()],
  });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.goto('/flows/product-discovery');

  const flow = page.getByRole('main');
  await flow
    .getByRole('textbox', { name: 'Note for product-engineer' })
    .fill('Add the user counts');
  await flow.getByRole('button', { name: 'Ask for changes' }).click();

  await expect(flow.getByText('product-discovery is working on your feedback')).toBeVisible();
  await expect(flow.getByText('You asked: Add the user counts')).toBeVisible();
  await expect(flow.getByRole('textbox', { name: 'Note for product-engineer' })).toBeVisible({
    timeout: claude.replyTimeoutMs,
  });
  const steps = flow.getByRole('list', { name: 'Steps of product-discovery' });
  await expect(steps.getByRole('paragraph').filter({ hasText: /^Done$/ })).toBeVisible();
  await expect(steps.getByText('Three teams asked for a feed of their routines.')).toBeHidden();
});

test('does not approve while the routine that waits is off', async ({ page, kombinat }) => {
  addProductFlow(kombinat);
  kombinat.addRoutine({
    name: 'product-engineer',
    startsAfter: 'product-discovery',
    approval: true,
    enabled: false,
  });
  const reviewed = kombinat.addRun({ routine: 'product-discovery', resultText: RESULT });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.goto('/flows/product-discovery');

  const flow = page.getByRole('main');
  await expect(flow.getByRole('button', { name: 'Approve' })).toBeDisabled();
  await expect(flow.getByRole('button', { name: 'Approve' })).toHaveAccessibleDescription(
    'product-engineer is off. Turn it on to approve.',
  );
});

test('does not offer to ask for changes when the reviewed run cannot take a reply', async ({
  page,
  kombinat,
}) => {
  kombinat.addRoutine({ name: 'disk-report', agent: 'command', command: 'df -h' });
  kombinat.addRoutine({ name: 'disk-cleanup', startsAfter: 'disk-report', approval: true });
  const reviewed = kombinat.addRun({
    routine: 'disk-report',
    agent: 'command',
    resultText: 'The disk is 91% full.',
  });
  kombinat.addApproval({ nextRoutine: 'disk-cleanup', reviewedRun: reviewed });
  await page.goto('/flows/disk-report');

  const flow = page.getByRole('main');
  await expect(flow.getByRole('button', { name: 'Approve' })).toBeVisible();
  await expect(flow.getByRole('button', { name: 'Ask for changes' })).toHaveCount(0);
});

test('Run now on the trigger starts the first routine of the flow', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'collect', agent: 'command', command: 'echo collected' });
  kombinat.addRoutine({ name: 'report', startsAfter: 'collect' });
  await page.goto('/flows/collect');

  const flow = page.getByRole('main');
  await expect(flow).toContainText('Run by handStarts collect');
  await flow.getByRole('button', { name: 'Run now collect' }).click();

  await expect.poll(async () => (await readRuns(page, 'collect')).length).toBe(1);
  await expect(
    flow.getByRole('list', { name: 'Steps of collect' }).getByRole('link', { name: /^collect/ }),
  ).toContainText('Succeeded', { timeout: 20_000 });
});
