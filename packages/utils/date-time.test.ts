import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addDays,
  checkIsSameDay,
  checkIsWeekend,
  countWholeDays,
  formatClockOrDayTime,
  formatDayTime,
  formatDuration,
  formatRelative,
  formatRelativeCompact,
  formatSpan,
  getDayStart,
  getDayWindowStart,
  getWeekStart,
  getWeekdayIndex,
  listDayWindowDates,
  parseLocalDate,
  toLocalDate,
} from './date-time';

const now = Date.parse('2026-10-06T12:00:00Z');
const offset = (ms: number) => new Date(now + ms).toISOString();

test('formatSpan is compact and drops minutes for long spans', () => {
  assert.equal(formatSpan(45_000), '45s');
  assert.equal(formatSpan(5 * 60_000 + 20_000), '5m');
  assert.equal(formatSpan(3 * 3_600_000 + 5 * 60_000), '3h 5m');
  assert.equal(formatSpan(13 * 3_600_000 + 5 * 60_000), '13h');
  assert.equal(formatSpan(50 * 3_600_000), '2d');
});

test('formatRelativeCompact says now, in or ago', () => {
  assert.equal(formatRelativeCompact(offset(4_000), now), 'now');
  assert.equal(formatRelativeCompact(offset(9 * 60_000), now), 'in 9m');
  assert.equal(formatRelativeCompact(offset(-50 * 60_000), now), '50m ago');
  assert.equal(formatRelativeCompact(null, now), '-');
});

test('formatRelative counts whole units in the past, as a duration does, and rounds the future', () => {
  assert.equal(formatRelative(offset(-110_000), now), '1 min. ago');
  assert.equal(formatRelative(offset(-(2 * 3_600_000 - 60_000)), now), '1 hr. ago');
  assert.equal(formatRelative(offset(110_000), now), 'in 2 min.');
});

test('formatDayTime gives the day and the clock without seconds', () => {
  assert.equal(formatDayTime(new Date(2026, 10, 19, 8, 33, 12).toISOString()), '19 Nov, 08:33');
});

test('formatClockOrDayTime gives the day only for times on another day', () => {
  const morning = new Date(2026, 10, 19, 8, 10).getTime();
  assert.equal(formatClockOrDayTime(new Date(2026, 10, 19, 13, 5).toISOString(), morning), '13:05');
  assert.equal(
    formatClockOrDayTime(new Date(2026, 10, 24, 13, 5).toISOString(), morning),
    '24 Nov, 13:05',
  );
});

test('formatDuration matches the dashboard', () => {
  assert.equal(formatDuration(null), '-');
  assert.equal(formatDuration(15_000), '15s');
  assert.equal(formatDuration(83_000), '1m 23s');
  assert.equal(formatDuration(3_900_000), '1h 5m');
});

test('adds days by the calendar and drops the time of day', () => {
  assert.deepEqual(addDays(new Date(2026, 8, 30, 18), 1), new Date(2026, 9, 1));
  assert.deepEqual(addDays(new Date(2026, 8, 30, 18), -30), new Date(2026, 7, 31));
  assert.deepEqual(getDayStart(new Date(2026, 8, 30, 18, 5)), new Date(2026, 8, 30));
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

test('tells times on the same day and days of the weekend', () => {
  assert.equal(checkIsSameDay(new Date(2026, 8, 30, 0, 5), new Date(2026, 8, 30, 23, 55)), true);
  assert.equal(checkIsSameDay(new Date(2026, 8, 30, 23, 55), new Date(2026, 9, 1, 0, 5)), false);
  assert.equal(checkIsWeekend(new Date(2026, 9, 3)), true);
  assert.equal(checkIsWeekend(new Date(2026, 9, 4)), true);
  assert.equal(checkIsWeekend(new Date(2026, 9, 5)), false);
});

test('counts whole days across a clock change', () => {
  assert.equal(countWholeDays(new Date(2026, 2, 28), new Date(2026, 2, 30)), 2);
  assert.equal(countWholeDays(new Date(2026, 9, 24), new Date(2026, 9, 26)), 2);
  assert.equal(countWholeDays(new Date(2026, 9, 26), new Date(2026, 9, 24)), -2);
});

test('a window of days ends today and starts at midnight of its first day', () => {
  const now = new Date(2026, 10, 20, 15);
  assert.deepEqual(getDayWindowStart(now, 7), new Date(2026, 10, 14));
  assert.deepEqual(getDayWindowStart(now, 1), new Date(2026, 10, 20));
  assert.deepEqual(listDayWindowDates(now, 7), [
    '2026-11-14',
    '2026-11-15',
    '2026-11-16',
    '2026-11-17',
    '2026-11-18',
    '2026-11-19',
    '2026-11-20',
  ]);
});

test('a local date reads as the midnight that starts that day, and writes back the same', () => {
  const date = parseLocalDate('2026-07-15');
  assert.deepEqual(
    [date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()],
    [2026, 6, 15, 0, 0],
  );
  assert.equal(toLocalDate(date), '2026-07-15');
});
