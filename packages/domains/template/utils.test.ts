import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ROUTINE_TEMPLATE_CATEGORIES, ROUTINE_TEMPLATES } from './templates';
import type { RoutineTemplate } from './types';
import {
  checkCanUseAgent,
  getTemplateCategoryLabel,
  getTemplateModel,
  getTemplateModelHint,
  getTemplateNeedLabel,
  listModelChoices,
} from './utils';

const template = (overrides: Partial<RoutineTemplate>): RoutineTemplate => {
  const [first] = ROUTINE_TEMPLATES;
  assert.ok(first);
  return { ...first, agent: 'claude', model: 'opus', ...overrides };
};

test('the model of a template stays with its agent, and another agent starts from its default', () => {
  assert.equal(getTemplateModel(template({}), 'claude'), 'opus');
  assert.equal(getTemplateModel(template({}), 'codex'), null);
  assert.equal(getTemplateModel(template({ model: null }), 'claude'), null);
});

test('the models to choose from keep the chosen one first when the machine does not name it', () => {
  const option = { name: 'claude' as const, isInstalled: true, models: ['opus', 'sonnet'] };
  assert.deepEqual(listModelChoices(option, 'sonnet'), ['opus', 'sonnet']);
  assert.deepEqual(listModelChoices(option, 'haiku'), ['haiku', 'opus', 'sonnet']);
  assert.deepEqual(listModelChoices(option, null), ['opus', 'sonnet']);
  assert.deepEqual(listModelChoices(undefined, 'opus'), ['opus']);
});

test('the hint of a model says whether it is the default, the template one or another', () => {
  assert.equal(
    getTemplateModelHint('codex', null, template({})),
    'The model Codex is set up to use',
  );
  assert.equal(getTemplateModelHint('claude', 'opus', template({})), 'The model of the template');
  assert.equal(getTemplateModelHint('claude', 'sonnet', template({})), 'The template uses opus');
  assert.equal(
    getTemplateModelHint('claude', 'sonnet', template({ model: null })),
    'The template leaves the model to the agent',
  );
});

test('a template of Claude or Codex can use either, and one of a command keeps its agent', () => {
  const agents = ['claude', 'codex', 'command'] as const;
  assert.deepEqual(
    agents.map(agent => checkCanUseAgent(template({}), agent)),
    [true, true, false],
  );
  assert.deepEqual(
    agents.map(agent => checkCanUseAgent(template({ agent: 'command', command: 'df -h' }), agent)),
    [false, false, true],
  );
});

test('the categories and needs of templates read as words', () => {
  assert.deepEqual(ROUTINE_TEMPLATE_CATEGORIES.map(getTemplateCategoryLabel), [
    'Code',
    'Product',
    'Watch',
    'Reports',
    'Home',
  ]);
  assert.deepEqual((['git-repository', 'github-cli', 'macos'] as const).map(getTemplateNeedLabel), [
    'Git repository',
    'GitHub CLI',
    'macOS',
  ]);
});
