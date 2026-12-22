import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  formatCalendarLength,
  formatEstimatedLength,
  getCalendarEntryLength,
  getCalendarEntryState,
} from './labels';
import { calendarEntryIdSchema } from './ids';
import { routineNameSchema } from '../routine/ids';
import type { CalendarEntry } from './types';
import { runIdSchema } from '../run/ids';
import type { RunStatus } from '../run/types';

const base = {
  id: calendarEntryIdSchema.parse('run:morning-digest:1'),
  routine: routineNameSchema.parse('morning-digest'),
  start: '2026-09-30T08:00:00.000Z',
  end: '2026-09-30T08:20:00.000Z',
  trigger: null,
  overlaps: [],
};

function makePlanned(estimated: boolean): CalendarEntry {
  return { ...base, kind: 'planned', status: null, runId: null, estimated };
}

function makeRun(status: RunStatus, end = base.end): CalendarEntry {
  return {
    ...base,
    end,
    kind: 'run',
    status,
    runId: runIdSchema.parse('1'),
    trigger: 'schedule',
    estimated: false,
  };
}

test('formats a length in minutes and hours', () => {
  assert.equal(formatCalendarLength(27), '27 min');
  assert.equal(formatCalendarLength(120), '2 h');
  assert.equal(formatCalendarLength(80), '1 h 20 min');
  assert.equal(formatCalendarLength(3), '3 min');
  assert.equal(formatCalendarLength(1), '1 min');
  assert.equal(formatCalendarLength(0.5), '<1 min');
  assert.equal(formatCalendarLength(0), '<1 min');
});

test('marks an estimated length', () => {
  assert.equal(formatEstimatedLength(10), 'est. ~10 min');
  assert.equal(formatEstimatedLength(80), 'est. ~1 h 20 min');
});

test('gives the length of each kind of entry', () => {
  const now = new Date('2026-09-30T08:08:00.000Z');
  assert.equal(getCalendarEntryLength(makePlanned(true), now), 'est. ~20 min');
  assert.equal(getCalendarEntryLength(makePlanned(false), now), 'est. ~20 min');
  assert.equal(
    getCalendarEntryLength(makeRun('succeeded', '2026-09-30T08:03:00.000Z'), now),
    '3 min',
  );
  assert.equal(
    getCalendarEntryLength(makeRun('failed', '2026-09-30T08:00:40.000Z'), now),
    '<1 min',
  );
  assert.equal(getCalendarEntryLength(makeRun('running'), now), null);
  assert.equal(getCalendarEntryLength(makeRun('waiting'), now), '8 min');
});

test('names the state of an entry, and none for a success or an estimated plan', () => {
  const now = new Date('2026-09-30T08:10:00.000Z');
  assert.equal(getCalendarEntryState(makePlanned(true), now), null);
  assert.equal(getCalendarEntryState(makePlanned(false), now), 'No past runs');
  assert.equal(getCalendarEntryState(makeRun('succeeded'), now), null);
  assert.equal(getCalendarEntryState(makeRun('running'), now), 'Running, 10 min so far');
  assert.equal(
    getCalendarEntryState(makeRun('running'), new Date('2026-09-30T08:00:30.000Z')),
    'Running, <1 min so far',
  );
  assert.equal(getCalendarEntryState(makeRun('waiting'), now), 'Waiting for limit');
});
