import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatCalendarLength, getCalendarEntryState } from './labels';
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

function makeRun(status: RunStatus): CalendarEntry {
  return {
    ...base,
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
});

test('names the state of an entry, and none for a success or an estimated plan', () => {
  const now = new Date('2026-09-30T08:10:00.000Z');
  assert.equal(getCalendarEntryState(makePlanned(true), now), null);
  assert.equal(getCalendarEntryState(makePlanned(false), now), 'No past runs');
  assert.equal(getCalendarEntryState(makeRun('succeeded'), now), null);
  assert.equal(getCalendarEntryState(makeRun('running'), now), 'Running, 10 min so far');
  assert.equal(getCalendarEntryState(makeRun('waiting'), now), 'Waiting for limit');
});
