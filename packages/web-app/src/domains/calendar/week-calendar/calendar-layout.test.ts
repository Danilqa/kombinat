import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MINUTES_PER_DAY,
  MIN_BLOCK_MINUTES,
  countViewSteps,
  formatTimeRange,
  formatViewHeading,
  getViewDays,
  getViewStart,
  getWeekStart,
  getWeekdayIndex,
  layoutDay,
} from './calendar-layout';
import type { TimedEntry } from './calendar-layout';

const dayStart = new Date(2026, 8, 30);

function at(hours: number, minutes = 0, dayOffset = 0): string {
  return new Date(2026, 8, 30 + dayOffset, hours, minutes).toISOString();
}

function makeEntry(id: string, start: string, end: string): TimedEntry {
  return { id, start, end };
}

interface Box {
  top: number;
  height: number;
  left: number;
  width: number;
}

function getBoxes(entries: TimedEntry[]): (id: string) => Box {
  const boxes = new Map(
    layoutDay(entries, dayStart).map(({ entry, top, height, left, width }) => [
      entry.id,
      { top, height, left, width },
    ]),
  );
  return id => {
    const box = boxes.get(id);
    assert.ok(box, `no box for ${id}`);
    return box;
  };
}

test('positions a single entry by time with full width', () => {
  const boxes = getBoxes([makeEntry('a', at(9), at(10, 30))]);
  assert.deepEqual(boxes('a'), { top: 9 * 60, height: 90, left: 0, width: 1 });
});

test('puts two intersecting entries side by side', () => {
  const boxes = getBoxes([makeEntry('a', at(9), at(10)), makeEntry('b', at(9, 30), at(11))]);
  assert.equal(boxes('a').left, 0);
  assert.equal(boxes('b').left, 0.5);
  assert.equal(boxes('a').width, 0.5);
  assert.equal(boxes('b').width, 0.5);
});

test('does not treat end-to-start touching entries as overlapping', () => {
  const boxes = getBoxes([makeEntry('a', at(9), at(10)), makeEntry('b', at(10), at(11))]);
  assert.equal(boxes('a').width, 1);
  assert.equal(boxes('b').width, 1);
  assert.equal(boxes('b').left, 0);
});

test('places the longer entry first when two start together', () => {
  const boxes = getBoxes([makeEntry('short', at(9), at(10)), makeEntry('long', at(9), at(12))]);
  assert.equal(boxes('long').left, 0);
  assert.equal(boxes('short').left, 0.5);
});

test('reuses a freed column inside a chained cluster', () => {
  const boxes = getBoxes([
    makeEntry('a', at(9), at(10)),
    makeEntry('b', at(9, 30), at(11)),
    makeEntry('c', at(10), at(11)),
  ]);
  assert.equal(boxes('c').left, 0);
  assert.equal(boxes('b').left, 0.5);
  assert.ok([boxes('a'), boxes('b'), boxes('c')].every(box => box.width === 0.5));
});

test('lays out separate clusters independently', () => {
  const boxes = getBoxes([
    makeEntry('a', at(1), at(2)),
    makeEntry('b', at(1), at(2)),
    makeEntry('c', at(1), at(2)),
    makeEntry('d', at(5), at(6)),
  ]);
  assert.equal(boxes('c').width, 1 / 3);
  assert.equal(boxes('d').width, 1);
});

test('gives very short entries the minimum height and lays them out by that height', () => {
  const boxes = getBoxes([
    makeEntry('a', at(8, 10), at(8, 20)),
    makeEntry('b', at(8, 30), at(8, 50)),
  ]);
  assert.equal(boxes('a').height, MIN_BLOCK_MINUTES);
  assert.equal(boxes('b').left, 0.5);
});

test('clips entries to the day and drops entries outside it', () => {
  const layout = layoutDay(
    [
      makeEntry('overnight', at(23, 0, -1), at(1)),
      makeEntry('late', at(23), at(1, 0, 1)),
      makeEntry('tomorrow', at(9, 0, 1), at(10, 0, 1)),
    ],
    dayStart,
  );
  const boxes = new Map(layout.map(({ entry, top, height }) => [entry.id, { top, height }]));
  assert.deepEqual(boxes.get('overnight'), { top: 0, height: 60 });
  assert.deepEqual(boxes.get('late'), { top: 23 * 60, height: 60 });
  assert.equal(boxes.get('tomorrow'), undefined);
});

test('keeps a minimum-height block at the end of the day inside the grid', () => {
  const boxes = getBoxes([makeEntry('a', at(23, 55), at(0, 0, 1))]);
  assert.equal(boxes('a').top + boxes('a').height, MINUTES_PER_DAY);
});

test('numbers weekdays from 0 on Monday to 6 on Sunday', () => {
  assert.equal(getWeekdayIndex(new Date(2026, 8, 28, 9)), 0);
  assert.equal(getWeekdayIndex(new Date(2026, 9, 2, 9)), 4);
  assert.equal(getWeekdayIndex(new Date(2026, 9, 4, 23)), 6);
});

test('starts the week on Monday', () => {
  assert.deepEqual(getWeekStart(new Date(2026, 8, 30, 18)), new Date(2026, 8, 28));
  assert.deepEqual(getWeekStart(new Date(2026, 9, 4, 23)), new Date(2026, 8, 28));
  assert.deepEqual(getWeekStart(new Date(2026, 9, 5, 0, 5)), new Date(2026, 9, 5));
});

test('gives each of many entries at the same hour a lane of its own', () => {
  const ids = Array.from({ length: 10 }, (_, index) => `routine-${index}`);
  const boxes = getBoxes(ids.map(id => makeEntry(id, at(9), at(9, 30))));
  const lefts = ids.map(id => boxes(id).left).sort((a, b) => a - b);
  assert.deepEqual(
    lefts,
    ids.map((_, index) => index / 10),
  );
  assert.ok(ids.every(id => boxes(id).width === 1 / 10));
});

test('starts a day view at midnight and a week view on Monday', () => {
  const evening = new Date(2026, 8, 30, 18);
  assert.deepEqual(getViewStart(evening, 'day'), new Date(2026, 8, 30));
  assert.deepEqual(getViewStart(evening, 'week'), new Date(2026, 8, 28));
});

test('lists the days a view shows', () => {
  assert.deepEqual(getViewDays(new Date(2026, 8, 30, 18), 'day'), [new Date(2026, 8, 30)]);
  const week = getViewDays(new Date(2026, 8, 30, 18), 'week');
  assert.equal(week.length, 7);
  assert.deepEqual(week[0], new Date(2026, 8, 28));
  assert.deepEqual(week[6], new Date(2026, 9, 4));
});

test('counts the steps of a view between two days, across a week boundary', () => {
  const sunday = new Date(2026, 9, 4, 23);
  const monday = new Date(2026, 9, 5, 0, 5);
  assert.equal(countViewSteps(sunday, monday, 'day'), 1);
  assert.equal(countViewSteps(sunday, monday, 'week'), 1);
  assert.equal(countViewSteps(monday, sunday, 'day'), -1);
  assert.equal(countViewSteps(new Date(2026, 8, 28), sunday, 'week'), 0);
  assert.equal(countViewSteps(new Date(2026, 8, 28), new Date(2026, 9, 19), 'week'), 3);
});

test('counts whole days across a clock change', () => {
  assert.equal(countViewSteps(new Date(2026, 2, 28, 12), new Date(2026, 2, 30, 12), 'day'), 2);
  assert.equal(countViewSteps(new Date(2026, 9, 24, 12), new Date(2026, 9, 26, 12), 'day'), 2);
});

test('heads a day view with the day and a week view with its range', () => {
  assert.equal(formatViewHeading(new Date(2026, 8, 30, 18), 'day'), 'Wed 30 Sep');
  assert.equal(formatViewHeading(new Date(2026, 8, 30, 18), 'week'), '28 Sep – 4 Oct');
});

test('formats the time range of an entry', () => {
  assert.equal(formatTimeRange(makeEntry('a', at(9), at(9, 20))), '09:00–09:20');
});
