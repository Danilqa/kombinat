import { routineNameSchema } from 'domains/routine/ids';

import { REPO, OPUS, SONNET } from '../shared';
import { bash, edit, hook, init, modelFallback, read, text, type TranscriptStep } from '../steps';
import type { DemoOutcome, DemoRoutine } from '../types';

const AGENT_QUEUE_COMMAND =
  "gh issue list --label agent --state open --json number,title --jq 'sort_by(.number)'";

const OPENED_RESULT =
  'Opened 3 draft pull requests: #491 Remember the last report filter, #492 Show the invoice number in the email subject and #493 Add a loading state to the export button. Left a question on #388: should archived clients count toward the plan limit?';
const STREAM_IDLE_ERROR = 'API Error: Stream idle timeout - partial response received';

const nightAgentSteps: TranscriptStep[] = [
  hook('git switch main && git pull --ff-only', 0, 'Already up to date.'),
  init({ model: OPUS, cwd: REPO, toolCount: 32, permissionMode: 'bypassPermissions' }),
  bash(
    AGENT_QUEUE_COMMAND,
    `[{"number":388,"title":"Archived clients and the plan limit"},
 {"number":402,"title":"Remember the last report filter"},
 {"number":417,"title":"Invoice number in the email subject"},
 {"number":421,"title":"Loading state on the export button"}]`,
  ),
  bash(
    'gh issue view 388 --json body --jq .body',
    'Archived clients should not count toward the plan limit. Or should they? Check with product.',
  ),
  bash(
    'gh issue comment 388 --body "Should archived clients count toward the plan limit? I will pick this up once it is decided."',
    'https://github.com/acme/web/issues/388#issuecomment-2481190',
  ),
  text('#388 needs a product decision, so I left a question. Moving on to #402.'),
  bash(
    'git switch -c agent/402-remember-report-filter',
    "Switched to a new branch 'agent/402-remember-report-filter'",
  ),
  read(
    `${REPO}/src/reports/use-report-filter.ts`,
    `1  export function useReportFilter() {
2    const [filter, setFilter] = useState<ReportFilter>(DEFAULT_FILTER);
3    return { filter, setFilter };
4  }`,
  ),
  edit(
    `${REPO}/src/reports/use-report-filter.ts`,
    'const [filter, setFilter] = useState<ReportFilter>(DEFAULT_FILTER);',
    "const [filter, setFilter] = useStoredState<ReportFilter>('report-filter', DEFAULT_FILTER);",
  ),
  bash(
    'pnpm typecheck && pnpm lint && pnpm test',
    ` Test Files  39 passed (39)
  Tests  217 passed (217)`,
  ),
  bash(
    'gh pr create --draft --title "Remember the last report filter" --body-file /tmp/pr-402.md',
    'https://github.com/acme/web/pull/491',
  ),
  text('Opened #491. Doing the same for #417 and #421.'),
  bash(
    'gh pr create --draft --title "Show the invoice number in the email subject" --body-file /tmp/pr-417.md',
    'https://github.com/acme/web/pull/492',
  ),
  bash(
    'gh pr create --draft --title "Add a loading state to the export button" --body-file /tmp/pr-421.md',
    'https://github.com/acme/web/pull/493',
  ),
];

interface IdeaBuild {
  id: string;
  minutes: number;
  costUsd: number;
  numTurns: number;
  plan: string;
  branch: string;
  file: string;
  code: string;
  oldLine: string;
  newLine: string;
  title: string;
  pullRequest: number;
  resultText: string;
}

function toBuiltOutcome({
  id,
  minutes,
  costUsd,
  numTurns,
  resultText,
  ...build
}: IdeaBuild): DemoOutcome {
  const file = `${REPO}/src/invoices/${build.file}`;
  return {
    id,
    weight: 0,
    status: 'succeeded',
    minutes,
    costUsd,
    numTurns,
    resultText,
    steps: [
      hook('git switch main && git pull --ff-only', 0, 'Already up to date.'),
      init({ model: OPUS, cwd: REPO, toolCount: 32, permissionMode: 'bypassPermissions' }),
      text(build.plan),
      bash(`git switch -c ${build.branch}`, `Switched to a new branch '${build.branch}'`),
      read(file, build.code),
      edit(file, build.oldLine, build.newLine),
      bash(
        'pnpm typecheck && pnpm lint && pnpm test',
        ` Test Files  40 passed (40)
  Tests  221 passed (221)`,
      ),
      bash(
        `gh pr create --draft --title "${build.title}" --body-file /tmp/pr-${build.branch.replace('agent/', '')}.md`,
        `https://github.com/acme/web/pull/${build.pullRequest}`,
      ),
    ],
  };
}

const DOWNLOAD_ITEM = '<MenuItem onSelect={() => download(invoice)}>Download PDF</MenuItem>';
const EXPORT_ACTION = '<BulkAction onSelect={() => exportCsv(selected)}>Export</BulkAction>';

export const nightAgentTasks: DemoRoutine = {
  name: routineNameSchema.parse('night-agent-tasks'),
  description: 'Works through the issues labelled agent while I sleep',
  schedule: '0 2 * * *',
  enabled: true,
  agent: 'claude',
  model: OPUS,
  fallbackModel: SONNET,
  effort: 'xhigh',
  permissionMode: 'bypassPermissions',
  command: null,
  cwd: REPO,
  startsAfter: routineNameSchema.parse('product-discovery'),
  startsWhen: 'has-findings',
  approval: true,
  timeoutMinutes: 240,
  retries: 2,
  maxBudgetUsd: 5,
  maxBudgetTokens: 8_000_000,
  prompt: `Pick up the open issues labelled \`agent\` in this repo, oldest first, until the queue is empty.

For each one, create a branch, implement it, add or update tests, and run \`pnpm typecheck\`, \`pnpm lint\` and \`pnpm test\`. Open a draft pull request that links the issue and explains the change. If the issue is unclear or needs a product decision, leave a question on it and move on.

Never merge, and keep one issue per branch.

When the run starts from an approved product idea, build only the smallest version that the idea describes, in one draft pull request, and leave the queue for the next night.`,
  runModel: OPUS,
  outcomes: [
    {
      id: 'opened',
      weight: 3,
      status: 'succeeded',
      minutes: 46,
      costUsd: 3.12,
      numTurns: 58,
      resultText: OPENED_RESULT,
      steps: nightAgentSteps,
    },
    {
      id: 'retried',
      weight: 0,
      status: 'succeeded',
      minutes: 46,
      costUsd: 3.31,
      numTurns: 61,
      resultText: OPENED_RESULT,
      retry: { error: STREAM_IDLE_ERROR, afterStep: 9 },
      steps: nightAgentSteps,
    },
    {
      id: 'empty',
      weight: 1,
      status: 'succeeded',
      minutes: 1,
      costUsd: 0.05,
      numTurns: 3,
      resultText: 'No open issues are labelled agent.',
      steps: [
        hook('git switch main && git pull --ff-only', 0, 'Already up to date.'),
        init({ model: OPUS, cwd: REPO, toolCount: 32, permissionMode: 'bypassPermissions' }),
        bash(AGENT_QUEUE_COMMAND, '[]'),
      ],
    },
    {
      id: 'budget',
      weight: 0,
      status: 'failed',
      minutes: 71,
      costUsd: 5,
      numTurns: 83,
      resultText:
        'Reached the $5.00 budget after 2 of 5 issues: opened #470 and #471. #474, #476 and #480 are still in the queue.',
      error:
        'Reached the $5.00 budget after 2 of 5 issues: opened #470 and #471. #474, #476 and #480 are still in the queue.',
      steps: [
        hook('git switch main && git pull --ff-only', 0, 'Updating 4e81d07..9f2c1ab\nFast-forward'),
        init({ model: OPUS, cwd: REPO, toolCount: 32, permissionMode: 'bypassPermissions' }),
        bash(
          AGENT_QUEUE_COMMAND,
          '[{"number":466,"title":"Bulk archive clients"},{"number":468,"title":"Sort invoices by due date"},…3 more]',
        ),
        bash(
          'gh pr create --draft --title "Bulk archive clients" --body-file /tmp/pr-466.md',
          'https://github.com/acme/web/pull/470',
        ),
        bash(
          'gh pr create --draft --title "Sort invoices by due date" --body-file /tmp/pr-468.md',
          'https://github.com/acme/web/pull/471',
        ),
        text('Starting #474: the PDF export has to keep table headers on every page.'),
      ],
    },
    {
      id: 'fallback',
      weight: 0,
      status: 'succeeded',
      minutes: 38,
      costUsd: 1.94,
      numTurns: 44,
      model: SONNET,
      resultText:
        'Opened 2 draft pull requests: #486 Keep the table headers on every page of the PDF export and #487 Show the client name in the invoice reminder email.',
      steps: [
        hook('git switch main && git pull --ff-only', 0, 'Updating 9f2c1ab..c41e7d2\nFast-forward'),
        init({ model: OPUS, cwd: REPO, toolCount: 32, permissionMode: 'bypassPermissions' }),
        modelFallback(OPUS, SONNET, 'overloaded'),
        bash(
          AGENT_QUEUE_COMMAND,
          '[{"number":474,"title":"PDF export: table headers on every page"},{"number":479,"title":"Client name in the reminder email"}]',
        ),
        bash(
          'gh pr create --draft --title "Keep the table headers on every page of the PDF export" --body-file /tmp/pr-474.md',
          'https://github.com/acme/web/pull/486',
        ),
        bash(
          'gh pr create --draft --title "Show the client name in the invoice reminder email" --body-file /tmp/pr-479.md',
          'https://github.com/acme/web/pull/487',
        ),
        text(
          'Opened 2 draft pull requests: #486 Keep the table headers on every page of the PDF export and #487 Show the client name in the invoice reminder email.',
        ),
      ],
    },
    toBuiltOutcome({
      id: 'built-duplicate',
      minutes: 24,
      costUsd: 1.46,
      numTurns: 31,
      plan: "The approved idea: duplicate an invoice from its menu, with today's date and the next invoice number. Building only that.",
      branch: 'agent/duplicate-invoice',
      file: 'invoice-menu.tsx',
      code: `1  export function InvoiceMenu({ invoice }: InvoiceMenuProps) {
2    return (
3      <Menu>
4        ${DOWNLOAD_ITEM}
5      </Menu>
6    );
7  }`,
      oldLine: DOWNLOAD_ITEM,
      newLine: `${DOWNLOAD_ITEM}
        <MenuItem onSelect={() => duplicate(invoice)}>Duplicate</MenuItem>`,
      title: 'Duplicate an invoice',
      pullRequest: 495,
      resultText:
        "Built the approved idea in draft pull request #495 Duplicate an invoice: the invoice menu has Duplicate, which opens a new draft with the same client, lines and notes, today's date and the next invoice number.",
    }),
    toBuiltOutcome({
      id: 'built-reminders',
      minutes: 21,
      costUsd: 1.31,
      numTurns: 28,
      plan: 'The approved idea: a Remind action for the selected overdue invoices that reuses the reminder email. Building only that.',
      branch: 'agent/remind-overdue',
      file: 'invoice-bulk-actions.tsx',
      code: `1  export function InvoiceBulkActions({ selected }: InvoiceBulkActionsProps) {
2    return (
3      <BulkBar count={selected.length}>
4        ${EXPORT_ACTION}
5      </BulkBar>
6    );
7  }`,
      oldLine: EXPORT_ACTION,
      newLine: `${EXPORT_ACTION}
        <BulkAction onSelect={() => confirmReminders(selected.filter(isOverdue))}>Remind</BulkAction>`,
      title: 'Remind the selected overdue clients',
      pullRequest: 496,
      resultText:
        'Built the approved idea in draft pull request #496 Remind the selected overdue clients: a Remind action in the invoices list sends the existing reminder email to each selected overdue invoice after a confirm dialog.',
    }),
  ],
  pins: [
    { slotsAgo: 0, outcome: 'retried' },
    { slotsAgo: 1, outcome: 'fallback' },
    { slotsAgo: 3, outcome: 'budget' },
  ],
};
