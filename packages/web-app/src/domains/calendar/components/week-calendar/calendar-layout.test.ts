import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MINUTES_PER_DAY,
  countViewSteps,
  formatViewHeading,
  getViewDays,
  layoutDay,
  layoutPanel,
} from './calendar-layout';
import type { TimedEntry } from './calendar-layout';

const dayStart = new Date(2026, 8, 30);
const now = new Date(2026, 8, 30, 14, 20);

interface TestEntry extends TimedEntry {
  isInProgress: boolean;
}

function at(hours: number, minutes = 0, dayOffset = 0): string {
  return new Date(2026, 8, 30 + dayOffset, hours, minutes).toISOString();
}

function makeEntry(id: string, start: string, end: string, isInProgress = false): TestEntry {
  return { id, start, end, isInProgress };
}

function layout(entries: TestEntry[]) {
  const inProgressIds = new Set(entries.filter(entry => entry.isInProgress).map(entry => entry.id));
  return layoutDay(entries, dayStart, { now, inProgressIds });
}

function getDepths(entries: TestEntry[]): Record<string, number> {
  return Object.fromEntries(layout(entries).map(item => [item.entry.id, item.depth]));
}

test('draws a lone run at full width, at its own minutes', () => {
  const [item] = layout([makeEntry('a', at(9), at(10, 30))]);
  assert.deepEqual(
    { start: item?.start, end: item?.end, depth: item?.depth },
    { start: 9 * 60, end: 10 * 60 + 30, depth: 0 },
  );
});

test('indents a run by the earlier runs still going at its start, and steps back out', () => {
  const depths = getDepths([
    makeEntry('a', at(8), at(9)),
    makeEntry('b', at(8, 10), at(8, 40)),
    makeEntry('c', at(8, 20), at(8, 30)),
    makeEntry('d', at(8, 35), at(8, 50)),
    makeEntry('e', at(9), at(9, 10)),
  ]);
  assert.deepEqual(depths, { a: 0, b: 1, c: 2, d: 2, e: 0 });
});

test('does not indent a run that starts as another ends', () => {
  assert.deepEqual(getDepths([makeEntry('a', at(9), at(10)), makeEntry('b', at(10), at(11))]), {
    a: 0,
    b: 0,
  });
});

test('stacks runs of the same minute in one cascade, the longest first', () => {
  const items = layout([
    makeEntry('short', at(9), at(9, 10)),
    makeEntry('long', at(9), at(10)),
    makeEntry('mid', at(9), at(9, 30)),
  ]);
  assert.deepEqual(
    items.map(item => [item.entry.id, item.depth]),
    [
      ['long', 0],
      ['mid', 1],
      ['short', 2],
    ],
  );
});

test('puts a run carried over from the day before first, from midnight', () => {
  const items = layout([
    makeEntry('early', at(0), at(0, 30)),
    makeEntry('overnight', at(23, 0, -1), at(1)),
  ]);
  const [first, second] = items;
  assert.ok(first && second);
  assert.equal(first.entry.id, 'overnight');
  assert.equal(first.isCarriedOver, true);
  assert.equal(first.start, 0);
  assert.equal(second.depth, 1);
});

test('cuts a run that crosses midnight at the end of its first day and drops other days', () => {
  const items = layout([
    makeEntry('late', at(23), at(1, 0, 1)),
    makeEntry('tomorrow', at(9, 0, 1), at(10, 0, 1)),
  ]);
  assert.deepEqual(
    items.map(item => [item.entry.id, item.start, item.end]),
    [['late', 23 * 60, MINUTES_PER_DAY]],
  );
});

test('ends a run in progress at now, whatever end it reports', () => {
  const [running] = layout([makeEntry('running', at(14), at(14, 5), true)]);
  assert.equal(running?.end, 14 * 60 + 20);
});

test('keeps waiting and retrying runs, which have not started work, in the cascade until now', () => {
  const depths = getDepths([
    makeEntry('retrying', at(14), at(14), true),
    makeEntry('waiting', at(14), at(14), true),
    makeEntry('running', at(14, 10), at(14, 10), true),
  ]);
  assert.deepEqual(depths, { retrying: 0, waiting: 1, running: 2 });
});

test('gives each same-start title its own row and holds the next start below a covered title', () => {
  const panel = layoutPanel(
    [
      layout([
        makeEntry('a', at(9), at(10)),
        makeEntry('b', at(9), at(9, 30)),
        makeEntry('c', at(9, 5), at(9, 20)),
      ]),
    ],
    60,
    null,
  );
  const [a, b, c] = panel.days[0] ?? [];
  assert.ok(a && b && c);
  assert.equal(b.titleLine, a.titleLine + 1);
  assert.equal(panel.rows[a.titleLine - 1], 0);
  assert.equal(panel.rows[b.titleLine - 1], 5);
  assert.equal(a.sizerEndLine, b.titleLine);
  assert.equal(b.sizerEndLine, c.titleLine);
  assert.equal(c.sizerEndLine, null);
  assert.ok(a.endLine > c.endLine);
});

test('scales quiet hours by the hour height and puts every hour and now on a line', () => {
  const panel = layoutPanel([[]], 48, 14 * 60 + 20);
  assert.equal(panel.rows.length, 25);
  assert.equal(
    panel.rows.reduce((sum, row) => sum + row, 0),
    48 * 24,
  );
  assert.equal(panel.hours.length, 24);
  assert.equal(panel.hours[14]?.line, 15);
  assert.equal(panel.nowLine, 16);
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

test('holds the next hour line below the title of a run that starts just before it', () => {
  const panel = layoutPanel([layout([makeEntry('late', at(2, 59), at(3, 20))])], 60, null);
  const [late] = panel.days[0] ?? [];
  const threeOClock = panel.hours[3];
  assert.ok(late && threeOClock);
  assert.equal(late.sizerEndLine, threeOClock.line);
  assert.equal(panel.rows[late.titleLine - 1], 1);
});

test('needs no hold for a run that ends before the next hour', () => {
  const panel = layoutPanel([layout([makeEntry('short', at(2, 40), at(2, 50))])], 60, null);
  assert.equal(panel.days[0]?.[0]?.sizerEndLine, null);
});
