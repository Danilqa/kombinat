import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import {
  describeScheduleValue,
  getBudgetLabel,
  getGroupLabel,
  getScheduleLabel,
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
