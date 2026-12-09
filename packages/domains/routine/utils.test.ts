import assert from 'node:assert/strict';
import { test } from 'node:test';

import { accountNameSchema } from '../agent/ids';
import { routineNameSchema } from './ids';
import {
  checkHasWebhookOrPoll,
  checkShowsAccount,
  countChangedLines,
  describeScheduleValue,
  getBudgetLabel,
  getGroupLabel,
  getDisabledRoutineError,
  getQueuedRunsPaceLabel,
  getRoutineExistsError,
  getScheduleLabel,
  getScheduleValueError,
  getUnknownRoutineError,
  getWebhookOrPollLabel,
  getWebhookPath,
  listGroupRoutines,
  listGroups,
} from './utils';

test('groups are listed once each, by name', () => {
  const groups = [
    { group: 'skill-loop' },
    { group: null },
    { group: 'on-call' },
    { group: 'skill-loop' },
  ];
  assert.deepEqual(listGroups(groups), ['on-call', 'skill-loop']);
  assert.deepEqual(listGroups([{ group: null }]), []);
});

test('a group reads as words, with its first letter in capitals', () => {
  assert.equal(getGroupLabel('release-train'), 'Release train');
  assert.equal(getGroupLabel('on-call'), 'On call');
  assert.equal(getGroupLabel('v2-checks'), 'V2 checks');
});

test('a group lists its own routines, all lists every routine and none the ones without a group', () => {
  const routines = [
    { name: 'skill-audit', group: 'skill-loop' },
    { name: 'say-hello', group: null },
    { name: 'on-call-triage', group: 'on-call' },
  ];
  const names = (group: string) => listGroupRoutines(routines, group).map(({ name }) => name);
  assert.deepEqual(names('skill-loop'), ['skill-audit']);
  assert.deepEqual(names('all'), ['skill-audit', 'say-hello', 'on-call-triage']);
  assert.deepEqual(names('none'), ['say-hello']);
});

test('a budget says its dollars, its tokens or both, and a token limit never reads rounded', () => {
  assert.equal(getBudgetLabel(null, null), null);
  assert.equal(getBudgetLabel(2, null), '$2.00');
  assert.equal(getBudgetLabel(null, 2_000_000), '2M tokens');
  assert.equal(getBudgetLabel(1.5, 750_000), '$1.50 or 750K tokens');
  assert.equal(getBudgetLabel(null, 1_250_000), '1.25M tokens');
  assert.equal(getBudgetLabel(null, 1_234_567), '1,234,567 tokens');
});

test('a schedule reads as Manual or as its cron in words, also as a routine file writes it', () => {
  assert.equal(getScheduleLabel(null), 'Manual');
  assert.equal(getScheduleLabel('0 8 * * 1-5'), 'Weekdays at 08:00');
  assert.equal(describeScheduleValue(' manual '), 'Manual');
  assert.equal(describeScheduleValue('0 8 * * 1-5'), 'Weekdays at 08:00');
  assert.equal(describeScheduleValue('every day'), null);
});

test('the webhook of a routine is the path of its route, with the name encoded', () => {
  assert.equal(
    getWebhookPath(routineNameSchema.parse('linear-triage')),
    '/api/routines/linear-triage/webhook',
  );
});

test('a routine that is not there answers 404, and a disabled one 409', () => {
  const routine = routineNameSchema.parse('pr-review');
  assert.deepEqual(getUnknownRoutineError(routine), {
    status: 404,
    error: 'Unknown routine pr-review',
  });
  assert.deepEqual(getDisabledRoutineError(routine), {
    status: 409,
    error: 'pr-review is disabled, set enabled: true in its frontmatter',
  });
});

test('a name that is taken answers 409', () => {
  assert.deepEqual(getRoutineExistsError(routineNameSchema.parse('pr-review')), {
    status: 409,
    error: 'A routine named pr-review already exists. Choose another name',
  });
});

test('a schedule that is neither a cron nor manual has an error', () => {
  assert.equal(getScheduleValueError('manual'), null);
  assert.equal(getScheduleValueError('0 9 * * 1-5'), null);
  assert.equal(getScheduleValueError('every day'), 'every day is not a cron schedule or manual');
});

test('a routine shows its account when its agent signs in and it names one or the machine has several', () => {
  const work = accountNameSchema.parse('work');
  const several = {
    accounts: [
      { name: null, routines: 1, claudeUsage: null },
      { name: work, routines: 1, claudeUsage: null },
    ],
  };
  const one = { accounts: [{ name: null, routines: 2, claudeUsage: null }] };
  assert.equal(checkShowsAccount({ agent: 'claude', account: work }, one), true);
  assert.equal(checkShowsAccount({ agent: 'claude', account: work }, undefined), true);
  assert.equal(checkShowsAccount({ agent: 'claude', account: null }, several), true);
  assert.equal(checkShowsAccount({ agent: 'codex', account: null }, one), false);
  assert.equal(checkShowsAccount({ agent: 'claude', account: null }, undefined), false);
  assert.equal(checkShowsAccount({ agent: 'command', account: null }, several), false);
});

test('a routine that takes webhooks or polls says so, and also when it has a schedule', () => {
  assert.equal(getWebhookOrPollLabel({ webhook: true, schedule: null }), 'Runs on webhook');
  assert.equal(
    getWebhookOrPollLabel({ webhook: true, schedule: '0 8 * * *' }),
    'Also runs on webhook',
  );
  assert.equal(getWebhookOrPollLabel({ webhook: false, schedule: null }), 'Polls for new items');
  assert.equal(
    getWebhookOrPollLabel({ webhook: false, schedule: '0 8 * * *' }),
    'Also polls for new items',
  );
});

test('queued runs start one after another, or as many at once as the routine allows', () => {
  assert.equal(getQueuedRunsPaceLabel(1), 'They start one after another, as each run ends.');
  assert.equal(getQueuedRunsPaceLabel(3), 'They start as runs end, up to 3 at once.');
});

test('a routine has a queue and a call log when it takes webhooks or polls', () => {
  assert.equal(checkHasWebhookOrPoll({ webhook: true, poll: null }), true);
  assert.equal(
    checkHasWebhookOrPoll({ webhook: false, poll: 'gh issue list --json number' }),
    true,
  );
  assert.equal(checkHasWebhookOrPoll({ webhook: false, poll: null }), false);
});

test('changed lines count what was added and removed, without blank lines, and a moved line as kept', () => {
  const before = [
    'Watch the deploys.',
    '',
    'Skip the staging ones.',
    'Skip the staging ones.',
  ].join('\n');
  const after = ['Skip the staging ones.', 'Watch the deploys.', '', '', 'Name the author.'].join(
    '\n',
  );
  assert.deepEqual(countChangedLines(before, after), { added: 1, removed: 1 });
  assert.deepEqual(countChangedLines('', after), { added: 3, removed: 0 });
  assert.deepEqual(countChangedLines(before, before), { added: 0, removed: 0 });
});
