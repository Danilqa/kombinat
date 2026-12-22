import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMatching } from 'ts-pattern';

import { routineNameSchema } from '../routine/ids';
import { runIdSchema } from '../run/ids';
import { makeRunRecord } from '../run/mocks';
import type { RunRecord, RunStatus } from '../run/types';
import { calendarEntryIdSchema } from './ids';
import type { CalendarRoutine } from './types';
import {
  buildCalendar,
  countOverlapPairs,
  estimatePlannedMinutes,
  getCalendarEntryTitle,
  parseCalendarRange,
} from './utils';

const routine = (name: string, schedule: string | null, timeoutMinutes = 55): CalendarRoutine => ({
  name: routineNameSchema.parse(name),
  schedule,
  enabled: true,
  timeoutMinutes,
});

const run = (
  name: string,
  startedAt: string,
  endedAt: string | null,
  status: RunStatus = 'succeeded',
): RunRecord =>
  makeRunRecord({
    id: runIdSchema.parse(startedAt),
    routine: routineNameSchema.parse(name),
    startedAt,
    endedAt,
    status,
  });

const toEntry = (id: string, overlaps: string[]) => ({
  id: calendarEntryIdSchema.parse(id),
  overlaps: overlaps.map(other => calendarEntryIdSchema.parse(other)),
});

test('counts each overlapping pair once', () => {
  const entries = [
    toEntry('a', ['b', 'c']),
    toEntry('b', ['a']),
    toEntry('c', ['a']),
    toEntry('d', []),
  ];
  assert.equal(countOverlapPairs(entries), 2);
});

const day = (index: number) => `2026-09-${String(10 + index).padStart(2, '0')}`;

const timed = (index: number, minutes: number, status: RunStatus = 'succeeded'): RunRecord =>
  run(
    'a',
    `${day(index)}T09:00:00Z`,
    new Date(Date.parse(`${day(index)}T09:00:00Z`) + minutes * 60_000).toISOString(),
    status,
  );

test('planned length is the median of the last successful runs', () => {
  const runs = [timed(9, 3), timed(8, 4), timed(7, 2)];
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), runs), {
    minutes: 3,
    estimated: true,
  });
});

test('failures and timeouts do not count while there are successes', () => {
  const runs = [
    timed(9, 0.2, 'failed'),
    timed(8, 30, 'timed_out'),
    timed(7, 6),
    timed(6, 0.5, 'failed'),
    timed(5, 30, 'timed_out'),
    timed(4, 8),
    timed(3, 7),
  ];
  assert.deepEqual(estimatePlannedMinutes(routine('a', null, 30), runs), {
    minutes: 7,
    estimated: true,
  });
});

test('without successes, the last finished runs that were not aborted count', () => {
  const runs = [
    timed(9, 40, 'aborted'),
    timed(8, 4, 'failed'),
    timed(7, 12, 'timed_out'),
    timed(6, 5, 'failed'),
    run('a', `${day(5)}T09:00:00Z`, null, 'running'),
  ];
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), runs), {
    minutes: 5,
    estimated: true,
  });
});

test('without past runs, the length is the default and not an estimate', () => {
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), []), {
    minutes: 20,
    estimated: false,
  });
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), [timed(9, 3, 'aborted')]), {
    minutes: 20,
    estimated: false,
  });
  assert.deepEqual(estimatePlannedMinutes(routine('a', null, 15), []), {
    minutes: 15,
    estimated: false,
  });
});

test('only the newest five successes count', () => {
  const runs = [timed(9, 2), timed(8, 2), timed(7, 3), timed(6, 9), timed(5, 9), timed(4, 9)];
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), runs), {
    minutes: 3,
    estimated: true,
  });
});

test('planned length is capped by the timeout', () => {
  const runs = [timed(9, 40), timed(8, 50), timed(7, 45)];
  assert.deepEqual(estimatePlannedMinutes(routine('a', null, 30), runs), {
    minutes: 30,
    estimated: true,
  });
});

test('a median under a minute plans one minute', () => {
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), [timed(9, 0.3), timed(8, 0.4)]), {
    minutes: 1,
    estimated: true,
  });
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), [timed(9, 0)]), {
    minutes: 1,
    estimated: true,
  });
});

test('the runs of other routines do not count', () => {
  const other = run('b', `${day(9)}T09:00:00Z`, `${day(9)}T09:30:00Z`);
  assert.deepEqual(estimatePlannedMinutes(routine('a', null), [other, timed(8, 4)]), {
    minutes: 4,
    estimated: true,
  });
});

test('a finished run ends when it ended, however short', () => {
  const now = new Date('2026-09-30T12:00:00Z');
  const entries = buildCalendar(
    [],
    [run('a', '2026-09-30T09:00:00Z', '2026-09-30T09:00:40Z')],
    [],
    new Date('2026-09-30T00:00:00Z'),
    new Date('2026-10-01T00:00:00Z'),
    now,
  );
  assert.equal(entries[0]?.end, '2026-09-30T09:00:40.000Z');
});

test('a planned entry lasts as long as its estimate', () => {
  const now = new Date('2026-09-30T00:00:00Z');
  const entries = buildCalendar(
    [routine('a', '0 9 * * *')],
    [timed(9, 3)],
    [],
    now,
    new Date('2026-10-01T00:00:00Z'),
    now,
  );
  const planned = entries.find(isMatching({ kind: 'planned' }));
  assert.ok(planned);
  assert.equal(Date.parse(planned.end) - Date.parse(planned.start), 3 * 60_000);
});

test('the title of an entry names its length and whether it is an estimate', () => {
  const now = new Date('2026-09-30T08:00:00Z');
  const entries = buildCalendar(
    [routine('a', '0 9 * * *'), routine('b', '30 9 * * *')],
    [
      timed(9, 3),
      run('c', '2026-09-29T09:00:00Z', '2026-09-29T09:00:40Z', 'failed'),
      run('d', '2026-09-30T07:50:00Z', null, 'running'),
    ],
    [],
    new Date('2026-09-29T00:00:00Z'),
    new Date('2026-10-02T00:00:00Z'),
    now,
  );
  const titleOf = (name: string) => {
    const entry = entries.find(e => e.routine === name);
    assert.ok(entry);
    return getCalendarEntryTitle(entry, null);
  };
  assert.match(titleOf('a'), /, planned \(est\. ~3 min\)$/);
  assert.match(titleOf('b'), /, planned \(default 20 min, no past runs\)$/);
  assert.match(titleOf('c'), /, failed, <1 min$/);
  assert.match(titleOf('d'), /, running$/);
});

test('short runs back to back do not overlap', () => {
  const now = new Date('2026-09-30T12:00:00Z');
  const entries = buildCalendar(
    [],
    [
      run('a', '2026-09-30T09:00:00Z', '2026-09-30T09:03:00Z'),
      run('b', '2026-09-30T09:05:00Z', '2026-09-30T09:07:00Z'),
    ],
    [],
    new Date('2026-09-30T00:00:00Z'),
    new Date('2026-10-01T00:00:00Z'),
    now,
  );
  assert.deepEqual(
    entries.map(entry => entry.overlaps.length),
    [0, 0],
  );
});

test('calendar has past runs and future planned occurrences only after now', () => {
  const now = new Date('2026-09-30T12:00:00');
  const from = new Date('2026-09-28T00:00:00');
  const to = new Date('2026-10-05T00:00:00');
  const runs = [run('a', '2026-09-29T09:00:12', '2026-09-29T09:20:00')];
  const entries = buildCalendar([routine('a', '0 9 * * *')], runs, [], from, to, now);
  assert.equal(entries.filter(isMatching({ kind: 'run' })).length, 1);
  const planned = entries.filter(isMatching({ kind: 'planned' }));
  assert.equal(planned.length, 4);
  const [first] = planned;
  assert.ok(first);
  assert.equal(first.start, new Date('2026-10-01T09:00:00').toISOString());
  assert.equal(first.estimated, true);
});

test('overlaps between different routines are marked both ways', () => {
  const now = new Date('2026-09-30T00:00:00');
  const entries = buildCalendar(
    [routine('hourly', '10 * * * *'), routine('daily', '20 9 * * *')],
    [],
    [],
    new Date('2026-09-30T00:00:00'),
    new Date('2026-09-30T23:59:00'),
    now,
  );
  const daily = entries.find(e => e.routine === 'daily');
  const hourly = entries.find(e => e.start === new Date('2026-09-30T09:10:00').toISOString());
  assert.ok(daily && hourly);
  assert.deepEqual(daily.overlaps, [hourly.id]);
  assert.ok(hourly.overlaps.includes(daily.id));
  assert.equal(
    entries.find(e => e.start === new Date('2026-09-30T10:10:00').toISOString())?.overlaps.length,
    0,
  );
});

test('a running run extends to now', () => {
  const now = new Date('2026-09-30T12:30:00Z');
  const entries = buildCalendar(
    [],
    [run('a', '2026-09-30T12:00:00Z', null, 'running')],
    [],
    new Date('2026-09-30T00:00:00Z'),
    new Date('2026-10-01T00:00:00Z'),
    now,
  );
  assert.equal(entries[0]?.end, now.toISOString());
});

test('one-time runs are planned blocks too, but only ahead of now and for enabled routines', () => {
  const now = new Date('2026-09-30T12:00:00');
  const oneTimeRun = (name: string, local: string) => ({
    routine: routineNameSchema.parse(name),
    at: new Date(local).toISOString(),
  });
  const entries = buildCalendar(
    [routine('manual', null, 15), { ...routine('paused', null), enabled: false }],
    [],
    [
      oneTimeRun('manual', '2026-09-30T11:00:00'),
      oneTimeRun('manual', '2026-10-01T02:00:00'),
      oneTimeRun('paused', '2026-10-01T03:00:00'),
    ],
    new Date('2026-09-28T00:00:00'),
    new Date('2026-10-05T00:00:00'),
    now,
  );
  assert.deepEqual(
    entries.map(({ id, kind, start, end }) => ({ id, kind, start, end })),
    [
      {
        id: calendarEntryIdSchema.parse(
          `once:manual:${new Date('2026-10-01T02:00:00').toISOString()}`,
        ),
        kind: 'planned',
        start: new Date('2026-10-01T02:00:00').toISOString(),
        end: new Date('2026-10-01T02:15:00').toISOString(),
      },
    ],
  );
});

test('a calendar range needs two ISO dates in order, at most 32 days apart', () => {
  const parse = (query: string) => parseCalendarRange(new URLSearchParams(query));
  assert.deepEqual(parse('from=2026-11-02T00:00:00Z&to=2026-11-09T00:00:00Z'), {
    from: new Date('2026-11-02T00:00:00Z'),
    to: new Date('2026-11-09T00:00:00Z'),
  });
  assert.notEqual(parse('from=2026-11-01T00:00:00Z&to=2026-12-03T00:00:00Z'), null);
  assert.equal(parse('from=2026-11-01T00:00:00Z&to=2026-12-03T00:00:01Z'), null);
  assert.equal(parse('from=2026-11-09T00:00:00Z&to=2026-11-09T00:00:00Z'), null);
  assert.equal(parse('from=2026-11-09T00:00:00Z&to=2026-11-02T00:00:00Z'), null);
  assert.equal(parse('from=monday&to=2026-11-09T00:00:00Z'), null);
  assert.equal(parse('from=2026-11-02T00:00:00Z'), null);
  assert.equal(parse(''), null);
});
