import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import { checkRoutineMatchesSearch } from './search';

test('a routine is found by its name, description, agent, model, schedule or folder', () => {
  const routine = {
    name: routineNameSchema.parse('triage-sentry'),
    description: 'Sorts new Sentry issues',
    agent: 'codex' as const,
    model: 'gpt-5.5',
    scheduleHuman: 'Weekdays at 08:00',
    cwd: '/code/backend',
  };
  for (const search of ['triage', 'sentry issues', 'codex', 'gpt-5', 'weekdays', 'backend']) {
    assert.equal(checkRoutineMatchesSearch(routine, search), true, search);
  }
  assert.equal(checkRoutineMatchesSearch(routine, 'sentry frontend'), false);
  assert.equal(checkRoutineMatchesSearch({ ...routine, model: null }, 'gpt'), false);
});
