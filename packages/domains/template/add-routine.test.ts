import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { decideAddRoutine } from './add-routine';
import { AGENT_KIND_ERROR } from './constants';
import { routineTemplateIdSchema } from './ids';
import type { RoutineTemplate } from './types';

const TEMPLATE: RoutineTemplate = {
  id: routineTemplateIdSchema.parse('review-pull-requests'),
  category: 'code',
  title: 'Review pull requests',
  description: 'Reviews the open pull requests',
  needs: ['git-repository'],
  schedule: '0 9 * * 1-5',
  cwd: '~/code/app',
  folderHint: 'The repository',
  agent: 'claude',
  model: null,
  effort: null,
  permissionMode: null,
  timeoutMinutes: 30,
  retries: 0,
  worktree: false,
  memory: true,
  check: null,
  command: null,
  prompt: 'Review the open pull requests.',
};

const CHOICES = {
  cwd: '/Users/ada/app',
  schedule: 'manual',
  agent: 'claude',
  model: null,
  prompt: 'Review them.',
};

test('a routine from a template takes the name and the choices of the body', () => {
  const body = JSON.stringify({ template: 'review-pull-requests', name: 'pr-review', ...CHOICES });
  assert.deepEqual(decideAddRoutine(body, [TEMPLATE]), {
    template: TEMPLATE,
    name: routineNameSchema.parse('pr-review'),
    choices: CHOICES,
  });
});

test('a body without every choice, or with a name that is not kebab-case, answers 400', () => {
  const error = {
    status: 400,
    error:
      'The body must be JSON with a template, a lowercase kebab-case name, a folder, a schedule, an agent, a model or null and a prompt',
  };
  assert.deepEqual(decideAddRoutine('{}', [TEMPLATE]), error);
  assert.deepEqual(
    decideAddRoutine(
      JSON.stringify({ template: 'review-pull-requests', name: 'PR review', ...CHOICES }),
      [TEMPLATE],
    ),
    error,
  );
});

test('a template that does not exist answers 404', () => {
  const body = JSON.stringify({ template: 'write-poems', name: 'poems', ...CHOICES });
  assert.deepEqual(decideAddRoutine(body, [TEMPLATE]), {
    status: 404,
    error: 'Unknown template write-poems',
  });
});

test('a schedule that is neither a cron nor manual answers 400', () => {
  const body = JSON.stringify({
    template: 'review-pull-requests',
    name: 'pr-review',
    ...CHOICES,
    schedule: 'every day',
  });
  assert.deepEqual(decideAddRoutine(body, [TEMPLATE]), {
    status: 400,
    error: 'every day is not a cron schedule or manual',
  });
});

test('an agent template cannot become a command, and a command template keeps its agent', () => {
  const command: RoutineTemplate = {
    ...TEMPLATE,
    id: routineTemplateIdSchema.parse('back-up-notes'),
    agent: 'command',
    command: 'rsync -a ~/notes ~/backup',
  };
  const error = { status: 400, error: AGENT_KIND_ERROR };
  const toBody = (template: string, agent: string) =>
    JSON.stringify({ template, name: 'swapped', ...CHOICES, agent });
  assert.deepEqual(decideAddRoutine(toBody('review-pull-requests', 'command'), [TEMPLATE]), error);
  assert.deepEqual(decideAddRoutine(toBody('back-up-notes', 'claude'), [command]), error);
  assert.deepEqual(decideAddRoutine(toBody('review-pull-requests', 'codex'), [TEMPLATE]), {
    template: TEMPLATE,
    name: routineNameSchema.parse('swapped'),
    choices: { ...CHOICES, agent: 'codex' },
  });
});

test('the template is checked before the schedule, and the schedule before the agent', () => {
  const toBody = (template: string) =>
    JSON.stringify({
      template,
      name: 'pr-review',
      ...CHOICES,
      schedule: 'every day',
      agent: 'command',
    });
  assert.deepEqual(decideAddRoutine(toBody('write-poems'), [TEMPLATE]), {
    status: 404,
    error: 'Unknown template write-poems',
  });
  assert.deepEqual(decideAddRoutine(toBody('review-pull-requests'), [TEMPLATE]), {
    status: 400,
    error: 'every day is not a cron schedule or manual',
  });
});
