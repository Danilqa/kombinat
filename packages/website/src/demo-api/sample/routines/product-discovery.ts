import { routineNameSchema } from 'domains/routine/ids';

import { REPO, OPUS, opusInit } from '../shared';
import { bash, mcp, text } from '../steps';
import type { DemoOutcome, DemoRoutine } from '../types';

const SINCE_LAST_RUN = { createdAfter: 'last run', state: 'all' };
const MIN_CONVERSATIONS = 15;

function toCheckOutput(conversationCount: number): string {
  return `New conversations since the last run: ${conversationCount}`;
}

interface IdeaEvidence {
  id: string;
  conversationCount: number;
  topics: string;
  usageQuery: string;
  usage: string;
  search: string;
  requests: string;
  resultText: string;
  revisedResultText?: string;
  approvedOutcome?: string;
}

function toIdeaOutcome({
  conversationCount,
  topics,
  usageQuery,
  usage,
  search,
  requests,
  ...answer
}: IdeaEvidence): DemoOutcome {
  return {
    ...answer,
    weight: 0,
    status: 'succeeded',
    minutes: 9,
    costUsd: 0.74,
    numTurns: 17,
    checkOutput: toCheckOutput(conversationCount),
    steps: [
      opusInit,
      mcp(
        'mcp__intercom__search_conversations',
        SINCE_LAST_RUN,
        `${conversationCount} conversations: ${topics}`,
      ),
      mcp('mcp__posthog__query', { query: usageQuery, days: 7 }, usage),
      bash(
        `gh issue list --label feature-request --search "${search}" --json number,title`,
        requests,
      ),
      text(answer.resultText),
    ],
  };
}

export const productDiscovery: DemoRoutine = {
  name: routineNameSchema.parse('product-discovery'),
  description: 'Finds what customers need next and suggests one small idea',
  schedule: '30 1,3,5 * * *',
  enabled: true,
  agent: 'claude',
  model: OPUS,
  effort: 'high',
  permissionMode: 'auto',
  command: null,
  cwd: REPO,
  check: {
    command: `n=$(~/bin/count-conversations --since-last-run); echo "New conversations since the last run: $n"; [ "$n" -ge ${MIN_CONVERSATIONS} ] || exit 78`,
    skipsOutcome: 'nothing',
    skipOutput: toCheckOutput(6),
  },
  timeoutMinutes: 20,
  maxBudgetUsd: 1,
  prompt: `Look for what our customers need next: the support conversations since your last run, product usage over the last 7 days, and the open feature requests.

When one need shows up in at least two of them, suggest one small idea in Markdown, in 120 words or fewer: what you saw, with numbers, the idea, and the smallest version worth building. A person reads it before night-agent-tasks builds it.

When nothing is strong enough, start your answer with "No idea" and say why in one line.`,
  runModel: OPUS,
  outcomes: [
    {
      id: 'nothing',
      weight: 1,
      status: 'succeeded',
      minutes: 4,
      costUsd: 0.21,
      numTurns: 6,
      resultText:
        "No idea strong enough tonight: the 12 new support chats and this week's usage repeat needs that already have issues.",
      steps: [
        opusInit,
        mcp(
          'mcp__intercom__search_conversations',
          SINCE_LAST_RUN,
          '12 conversations: 5 about billing, 4 how-to questions answered with an article, 3 about known issues (#412, #417)',
        ),
        text('Nothing new beyond the open issues, so no idea tonight.'),
      ],
    },
    toIdeaOutcome({
      id: 'remind-overdue',
      conversationCount: 27,
      topics: '9 ask how to chase several overdue invoices at once, 8 about billing, 10 others',
      usageQuery: 'reminder emails sent within 2 minutes of the previous one',
      usage: '31% of 2,140 reminder emails',
      search: 'reminder',
      requests: '[{"number":412,"title":"Send reminders for several invoices at once"}]',
      resultText: `## Remind every overdue client at once

**What I saw.** 9 support chats since Monday asked how to chase several overdue invoices together. In the last 7 days, 31% of reminder emails went out one by one, within 2 minutes of each other, and #412 asks for the same.

**The idea.** A Remind action for the overdue invoices selected in the invoices list.

**Smallest version worth building.** A bulk action that sends the existing reminder email to each selected invoice, after a dialog that shows how many clients get one. No new templates and no scheduling.`,
      revisedResultText: `## Remind every overdue client at once

**What I saw.** 9 support chats since Monday asked how to chase several overdue invoices together, 6 of them from accounts with more than 50 clients. In the last 7 days, 31% of reminder emails went out one by one, within 2 minutes of each other.

**The idea.** A Remind action for the overdue invoices selected in the invoices list.

**Smallest version worth building.** Changed after your note: at most 50 invoices per send, and the dialog lists the clients before anything goes out. It reuses the existing reminder email, with no new settings.`,
      approvedOutcome: 'built-reminders',
    }),
    toIdeaOutcome({
      id: 'duplicate-invoice',
      conversationCount: 31,
      topics: '14 ask how to copy an old invoice, 9 about billing, 8 others',
      usageQuery: 'invoices whose lines match an older invoice of the same client',
      usage: '22% of new invoices, 4 minutes on average to create',
      search: 'duplicate OR copy',
      requests: '[{"number":398,"title":"Copy an invoice"}]',
      resultText: `## Duplicate an invoice

**What I saw.** 14 support chats in two weeks asked how to copy last month's invoice. 22% of new invoices repeat the lines of an older one for the same client, and people take 4 minutes to retype them.

**The idea.** A Duplicate action that opens a new draft with the same client, lines and notes.

**Smallest version worth building.** Duplicate in the invoice's menu only, with today's date and the next invoice number. No recurring invoices yet.`,
      approvedOutcome: 'built-duplicate',
    }),
    toIdeaOutcome({
      id: 'client-portal',
      conversationCount: 19,
      topics:
        '5 ask whether a client can see all their invoices in one place, 3 of them from one account',
      usageQuery: 'invoice emails opened more than 3 times',
      usage: '7% of invoice emails',
      search: 'portal',
      requests: '[{"number":356,"title":"A page where clients see their invoices"}]',
      resultText: `## A page where clients see all their invoices

**What I saw.** 5 support chats this week asked whether a client can see every invoice in one place, 3 of them from the same account. 7% of invoice emails are opened more than 3 times, and #356 has asked for it since spring.

**The idea.** A page where a client finds all their open and paid invoices.

**Smallest version worth building.** A read-only page per client, reached by a private link in the invoice email. No sign-in and no payments.`,
    }),
  ],
  pins: [
    {
      slotsAgo: 1,
      outcome: 'client-portal',
      decision: {
        decision: 'decline',
        minutesAfter: 40,
        note: 'Too big for what we know. Bring it back if more accounts ask.',
      },
    },
    {
      slotsAgo: 2,
      outcome: 'duplicate-invoice',
      decision: {
        decision: 'approve',
        minutesAfter: 80,
        note: 'Go ahead, the menu is enough for now.',
      },
    },
  ],
  manualRuns: [{ minutesAgo: 40, outcome: 'remind-overdue' }],
};
