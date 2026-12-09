import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from './ids';
import { getFreeRoutineName, getRoutineExistsError, getRoutineNameError } from './name';

const toNamedRoutines = (...names: string[]) =>
  names.map(name => ({ name: routineNameSchema.parse(name) }));

test('a new routine takes the name it starts from, or the first number after it that is free', () => {
  assert.equal(getFreeRoutineName('pr-review', toNamedRoutines('daily-digest')), 'pr-review');
  assert.equal(getFreeRoutineName('pr-review', toNamedRoutines('pr-review')), 'pr-review-2');
  assert.equal(
    getFreeRoutineName('pr-review', toNamedRoutines('pr-review', 'pr-review-2')),
    'pr-review-3',
  );
});

test('a routine name is lowercase kebab-case and not taken', () => {
  const routines = toNamedRoutines('pr-review');
  assert.equal(getRoutineNameError('', routines), 'Enter a name for the routine');
  assert.equal(
    getRoutineNameError('PR review', routines),
    'Use lowercase letters, numbers and dashes, such as my-routine',
  );
  assert.equal(
    getRoutineNameError('-review', routines),
    'Use lowercase letters, numbers and dashes, such as my-routine',
  );
  assert.equal(
    getRoutineNameError('pr-review', routines),
    'A routine with this name exists. Choose another name',
  );
  assert.equal(getRoutineNameError('pr-review-2', routines), null);
});

test('a name that is taken answers 409', () => {
  assert.deepEqual(getRoutineExistsError(routineNameSchema.parse('pr-review')), {
    status: 409,
    error: 'A routine named pr-review already exists. Choose another name',
  });
});
