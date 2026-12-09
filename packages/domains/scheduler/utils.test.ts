import assert from 'node:assert/strict';
import { test } from 'node:test';

import { routineNameSchema } from '../routine/ids';
import { ONE_TIME_RUNS_LIMIT } from './constants';
import type { OneTimeRun } from './types';
import {
  addOneTimeRun,
  checkHasOneTimeRun,
  getNextRunAt,
  getOneTimeRunError,
  getRoutineNextRunAt,
  getRunLaterPresets,
  listPlannedStarts,
  listRoutineOneTimeRuns,
  removeOneTimeRun,
} from './utils';

const triage = routineNameSchema.parse('triage');
const oneTimeRun = (local: string, routine = triage): OneTimeRun => ({
  routine,
  at: new Date(local).toISOString(),
});

function getPresetTimes(now: string): Record<string, string> {
  return Object.fromEntries(
    getRunLaterPresets(new Date(now)).map(({ label, at }) => [label, at.toISOString()]),
  );
}

test('run later presets count from now in local time', () => {
  assert.deepEqual(getPresetTimes('2026-11-18T15:20:42'), {
    'In 1 hour': new Date('2026-11-18T16:21:00').toISOString(),
    'Tonight at 02:00': new Date('2026-11-19T02:00:00').toISOString(),
    'Tomorrow at 09:00': new Date('2026-11-19T09:00:00').toISOString(),
    'Next Monday at 09:00': new Date('2026-11-23T09:00:00').toISOString(),
    'In 1 week': new Date('2026-11-25T15:21:00').toISOString(),
  });
});

test('after midnight, tonight is the same night, and on a Monday next Monday is a week away', () => {
  const times = getPresetTimes('2026-11-23T01:10:00');
  assert.equal(times['Tonight at 02:00'], new Date('2026-11-23T02:00:00').toISOString());
  assert.equal(times['Next Monday at 09:00'], new Date('2026-11-30T09:00:00').toISOString());
});

test('a one-time run must be in the future, within a year and under the limit', () => {
  const now = new Date('2026-11-18T15:00:00');
  assert.equal(
    getOneTimeRunError([], oneTimeRun('2026-11-18T14:59:00'), now),
    'Choose a time in the future',
  );
  assert.equal(
    getOneTimeRunError([], oneTimeRun('2027-12-01T09:00:00'), now),
    'Choose a time within a year',
  );
  assert.equal(
    getOneTimeRunError([], { routine: triage, at: 'tonight' }, now),
    'The time must be an ISO date',
  );
  assert.equal(getOneTimeRunError([], oneTimeRun('2026-11-19T02:00:00'), now), null);

  const full = Array.from({ length: ONE_TIME_RUNS_LIMIT }, (_, day) =>
    oneTimeRun(`2026-12-${String(day + 1).padStart(2, '0')}T09:00:00`),
  );
  assert.match(
    getOneTimeRunError(full, oneTimeRun('2026-11-19T02:00:00'), now) ?? '',
    /cancel one/,
  );
  assert.equal(getOneTimeRunError(full, oneTimeRun('2026-12-01T09:00:00'), now), null);
  const other = oneTimeRun('2026-11-19T02:00:00', routineNameSchema.parse('other'));
  assert.equal(getOneTimeRunError(full, other, now), null);
});

test('one-time runs stay sorted by time and the same time is kept once', () => {
  const night = oneTimeRun('2026-11-19T02:00:00');
  const morning = oneTimeRun('2026-11-19T09:00:00');
  const runs = addOneTimeRun(addOneTimeRun([morning], night), { ...night });
  assert.deepEqual(runs, [night, morning]);
});

test('the next run is the earliest of the schedule and the one-time runs', () => {
  const night = oneTimeRun('2026-11-19T02:00:00');
  const cron = new Date('2026-11-19T08:00:00').toISOString();
  assert.equal(getNextRunAt(cron, [night]), night.at);
  assert.equal(getNextRunAt(cron, []), cron);
  assert.equal(getNextRunAt(null, [oneTimeRun('2026-11-20T09:00:00'), night]), night.at);
  assert.equal(getNextRunAt(null, []), null);
});

test('a routine runs next at its cron time or a one-time run, and never while disabled', () => {
  const now = new Date('2026-11-18T10:00:00');
  const weekdays = { schedule: '0 8 * * 1-5', enabled: true };
  const cron = new Date('2026-11-19T08:00:00').toISOString();
  const night = oneTimeRun('2026-11-19T02:00:00');
  assert.equal(getRoutineNextRunAt(weekdays, [], now), cron);
  assert.equal(getRoutineNextRunAt(weekdays, [night], now), night.at);
  assert.equal(getRoutineNextRunAt({ schedule: null, enabled: true }, [], now), null);
  assert.equal(getRoutineNextRunAt({ schedule: null, enabled: true }, [night], now), night.at);
  assert.equal(getRoutineNextRunAt({ ...weekdays, enabled: false }, [night], now), null);
  assert.equal(getRoutineNextRunAt({ schedule: null, enabled: false }, [night], now), null);
});

test('a routine lists its own one-time runs, and cancelling one removes only that time', () => {
  const deploy = routineNameSchema.parse('deploy');
  const night = oneTimeRun('2026-11-19T02:00:00');
  const morning = oneTimeRun('2026-11-19T09:00:00');
  const other = oneTimeRun('2026-11-19T02:00:00', deploy);
  const runs = [night, other, morning];
  assert.deepEqual(listRoutineOneTimeRuns(runs, triage), [night, morning]);
  assert.equal(checkHasOneTimeRun(runs, { ...night }), true);
  assert.equal(checkHasOneTimeRun(runs, oneTimeRun('2026-11-19T03:00:00')), false);
  assert.deepEqual(removeOneTimeRun(runs, night), [other, morning]);
});

test('the planned starts of a range are its cron times and the one-time runs of the routine in it', () => {
  const routine = { name: triage, schedule: '0 8 * * *', enabled: true };
  const from = new Date('2026-11-18T00:00:00');
  const to = new Date('2026-11-20T00:00:00');
  const night = oneTimeRun('2026-11-19T02:00:00');
  const oneTimeRuns = [
    night,
    oneTimeRun('2026-11-19T03:00:00', routineNameSchema.parse('deploy')),
    oneTimeRun('2026-11-21T02:00:00'),
  ];
  assert.deepEqual(listPlannedStarts(routine, oneTimeRuns, from, to), {
    scheduled: [new Date('2026-11-18T08:00:00'), new Date('2026-11-19T08:00:00')],
    once: [new Date(night.at)],
  });
  assert.deepEqual(listPlannedStarts({ ...routine, enabled: false }, oneTimeRuns, from, to), {
    scheduled: [],
    once: [],
  });
  assert.deepEqual(listPlannedStarts({ ...routine, schedule: null }, oneTimeRuns, from, to), {
    scheduled: [],
    once: [new Date(night.at)],
  });
});
