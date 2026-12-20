import { runsPageSchema } from 'domains/run/schemas';
import { expect, recordMoves, test } from 'e2e/web-app';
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

test('lists the flows and opens one as its template, whose waiting approval opens its flow run', async ({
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
  const steps = flow.getByRole('list', { name: 'Steps of product-discovery' });
  await expect(steps).toMatchAriaSnapshot(`
    - listitem:
      - link "product-discovery Proposes the next feature to build"
    - listitem:
      - text: Your approval You approve what product-discovery found before product-engineer starts 1 waiting
      - link /^Export the calendar as iCal .+ ago/
    - listitem:
      - link "product-engineer Builds the approved feature"
    - listitem:
      - link "tech-lead Starts when product-engineer succeeds"
  `);
  await steps.getByRole('link', { name: /^Export the calendar as iCal/ }).click();
  await expect(page).toHaveURL(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);
  await expect(page.getByRole('textbox', { name: 'Note for product-engineer' })).toBeVisible();

  await page.goto('/flows');
  const inbox = page.getByRole('banner').getByRole('button', { name: /Inbox/ });
  await expect(inbox).toHaveAccessibleName('Inbox 1 waiting for you');
  await inbox.click();
  await page
    .getByRole('dialog', { name: 'Inbox' })
    .getByRole('link', { name: /^product-discovery/ })
    .click();
  await expect(page).toHaveURL(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);
});

test('keeps the state of a flow still while the time of its last run counts up', async ({
  page,
  kombinat,
  time,
}) => {
  addProductFlow(kombinat);
  kombinat.addRun({ routine: 'product-discovery', startedAt: time.minutesAgo(5) });
  await page.clock.install();
  await page.goto('/flows');
  const flow = page.getByRole('link', { name: /^product-discovery/ });
  await expect(flow.locator('time')).toHaveText(/^just now/);
  const badge = flow.locator('[data-slot=badge]');
  const shown = await badge.boundingBox();

  await page.clock.runFor(60_000);

  await expect(flow.locator('time')).toHaveText(/^1 min\. ago/);
  expect(await badge.boundingBox()).toEqual(shown);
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
  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);

  const flow = page.getByRole('main');
  await flow.getByRole('textbox', { name: 'Note for product-engineer' }).fill('Keep it read-only');
  await flow.getByRole('button', { name: 'Approve' }).click();

  await expect(flow.getByRole('textbox', { name: 'Note for product-engineer' })).toBeHidden();
  await expect(flow.getByText('Waiting for you')).toHaveCount(0);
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
  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);

  const flow = page.getByRole('main');
  const approve = flow.getByRole('button', { name: 'Approve' });
  const decline = flow.getByRole('button', { name: 'Decline' });
  await decline.scrollIntoViewIfNeeded();
  const [idleApprove, idleDecline] = [await approve.boundingBox(), await decline.boundingBox()];
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>(resolve => {
    answer = resolve;
  });
  await page.route('**/decision', async route => {
    await isAnswered;
    await route.continue();
  });
  await decline.click();

  const declining = flow.getByRole('button', { name: /^Declining…/ });
  await expect(declining).toBeVisible();
  expect(await declining.boundingBox()).toEqual(idleDecline);
  expect(await approve.boundingBox()).toEqual(idleApprove);
  answer();
  await expect(flow.getByRole('button', { name: 'Approve' })).toBeHidden();
  await expect(flow.getByText('Waiting for you')).toHaveCount(0);
  for (let check = 0; check < 4; check += 1) {
    await page.waitForTimeout(500);
    expect(await readRuns(page, 'product-engineer')).toEqual([]);
  }
  await expect(
    flow
      .getByRole('list', { name: 'Steps of this flow run' })
      .getByText('Declined', { exact: true }),
  ).toBeVisible();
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
  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);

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
  const steps = flow.getByRole('list', { name: 'Steps of this flow run' });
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
  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);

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
  await page.goto(`/flows/disk-report/runs/disk-report/${reviewed.id}`);

  const flow = page.getByRole('main');
  await expect(flow.getByRole('button', { name: 'Approve' })).toBeVisible();
  await expect(flow.getByRole('button', { name: 'Ask for changes' })).toHaveCount(0);
});

test('Run now on the trigger starts the first routine of the flow', async ({ page, kombinat }) => {
  kombinat.addRoutine({ name: 'collect', agent: 'command', command: 'echo collected' });
  kombinat.addRoutine({ name: 'report', startsAfter: 'collect' });
  await page.goto('/flows/collect');

  const flow = page.getByRole('main');
  await expect(flow).toContainText('ManualStarts collect');
  await flow.getByRole('button', { name: 'Run now collect' }).click();

  await expect.poll(async () => (await readRuns(page, 'collect')).length).toBe(1);
  await expect(flow.getByRole('list', { name: 'Flow runs' })).toContainText('collected', {
    timeout: 20_000,
  });
});

test('a waiting approval older than the newest runs still opens its flow run', async ({
  page,
  kombinat,
  time,
}) => {
  kombinat.addRoutine({ name: 'hourly-scan' });
  kombinat.addRoutine({ name: 'act-on-scan', startsAfter: 'hourly-scan', approval: true });
  const oldest = kombinat.addRun({
    routine: 'hourly-scan',
    resultText: 'The oldest finding',
    startedAt: time.minutesAgo(60 * 60),
  });
  kombinat.addApproval({ nextRoutine: 'act-on-scan', reviewedRun: oldest });
  for (let hour = 55; hour >= 1; hour -= 1) {
    kombinat.addRun({
      routine: 'hourly-scan',
      resultText: `No findings in scan ${hour}`,
      startedAt: time.minutesAgo(hour * 60),
    });
  }
  await page.goto('/flows/hourly-scan');

  await page
    .getByRole('list', { name: 'Steps of hourly-scan' })
    .getByRole('link', { name: /^The oldest finding/ })
    .click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The oldest finding');
  await expect(page.getByRole('button', { name: /^Approve/ })).toBeVisible();
});

test('says when the reviewed run could not revise its result', async ({
  page,
  kombinat,
  claude,
}) => {
  addProductFlow(kombinat);
  const reviewed = kombinat.addRun({
    routine: 'product-discovery',
    resultText: RESULT,
    sessionId: 'b5c1e2d4',
    resumeCommand: 'claude --resume b5c1e2d4',
    events: [
      claude.init(),
      claude.text(RESULT),
      claude.result(),
      { type: 'message', text: 'Add the user counts', timing: 'after_run' },
      { type: 'reply_error', error: 'Claude exited with code 1' },
    ],
  });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);

  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'product-discovery could not revise the result: Claude exited with code 1',
  );
});

test('shows the error of a decision the daemon refuses', async ({ page, kombinat }) => {
  addProductFlow(kombinat);
  const reviewed = kombinat.addRun({ routine: 'product-discovery', resultText: RESULT });
  const approval = kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.route('**/api/events', route => route.abort());
  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);
  const approve = page.getByRole('button', { name: /^Approve/ });
  await expect(approve).toBeVisible();

  await page.request.post(`/api/approvals/${approval.id}/decision`, {
    data: { decision: 'decline' },
  });
  await approve.click();

  await expect(page.getByRole('alert')).toHaveText('This approval is already decided');
  const steps = page.getByRole('list', { name: 'Steps of this flow run' });
  await expect(steps.getByText('Declined', { exact: true })).toBeVisible();
});

test('a flow run still offers its decision when the runs of one of its steps do not load', async ({
  page,
  kombinat,
}) => {
  addProductFlow(kombinat);
  const reviewed = kombinat.addRun({ routine: 'product-discovery', resultText: RESULT });
  kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
  await page.route('**/api/runs?routine=tech-lead*', route =>
    route.fulfill({ status: 500, json: { error: 'The runs of tech-lead broke' } }),
  );

  await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);

  await expect(page.getByRole('list', { name: 'Steps of this flow run' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Approve/ })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('folds the older flow runs open, so the footer below glides', async ({
    page,
    kombinat,
    time,
  }) => {
    addProductFlow(kombinat);
    for (let index = 0; index < 12; index += 1) {
      kombinat.addRun({ routine: 'product-discovery', startedAt: time.minutesAgo(30 + index) });
    }
    await page.goto('/flows/product-discovery');
    const showMore = page.getByRole('button', { name: 'Show 4 more' });
    await showMore.scrollIntoViewIfNeeded();
    const moves = recordMoves(page.locator('footer'));

    await showMore.tap();

    const [footer] = await moves;
    expect(footer?.length).toBeGreaterThan(2);
    await expect(showMore).toBeHidden();
    await expect(page.getByRole('list', { name: 'Flow runs' }).getByRole('listitem')).toHaveCount(
      12,
    );
  });

  test('keeps the decisions of an approval on one row, at rest and while one is on its way', async ({
    page,
    kombinat,
  }) => {
    addProductFlow(kombinat);
    const reviewed = kombinat.addRun({
      routine: 'product-discovery',
      resultText: RESULT,
      sessionId: 'b5c1e2d4',
      resumeCommand: 'claude --resume b5c1e2d4',
    });
    kombinat.addApproval({ nextRoutine: 'product-engineer', reviewedRun: reviewed });
    await page.goto(`/flows/product-discovery/runs/product-discovery/${reviewed.id}`);
    const flow = page.getByRole('main');
    const decisions = flow.getByRole('button', { name: /^(Approv|Ask|Declin)/ });
    await expect(decisions).toHaveCount(3);
    await decisions.last().scrollIntoViewIfNeeded();
    const readBoxes = () =>
      decisions.evaluateAll(buttons =>
        buttons.map(button => {
          const { top, left, width } = button.getBoundingClientRect();
          return { top: Math.round(top), left, width };
        }),
      );
    const idle = await readBoxes();
    expect(new Set(idle.map(({ top }) => top)).size).toBe(1);
    const readRow = async () => (await readBoxes()).map(({ left, width }) => ({ left, width }));
    const idleRow = await readRow();
    await page.route('**/decision', () => undefined);

    await decisions.first().tap();

    await expect(flow.getByRole('button', { name: /^Approving…/ })).toBeVisible();
    expect(new Set((await readBoxes()).map(({ top }) => top)).size).toBe(1);
    expect(await readRow()).toEqual(idleRow);
  });
});
