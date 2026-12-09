import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineTemplateIdSchema } from './ids';
import { findRoutineTemplate } from './templates';

test('a template is found by its id, and an unknown id finds none', () => {
  const id = routineTemplateIdSchema.parse('fix-red-main');
  assert.equal(findRoutineTemplate(id)?.id, id);
  assert.equal(findRoutineTemplate(routineTemplateIdSchema.parse('write-my-essay')), null);
});
