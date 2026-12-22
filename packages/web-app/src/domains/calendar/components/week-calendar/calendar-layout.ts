import { match } from 'ts-pattern';
import {
  MINUTE_MS,
  addDays,
  countWholeDays,
  formatDayMonth,
  formatWeekday,
  getDayStart,
  getWeekStart,
} from 'utils/date-time';

export const MINUTES_PER_DAY = 24 * 60;

export type CalendarView = 'week' | 'day';

export const VIEW_DAYS: Record<CalendarView, number> = { week: 7, day: 1 };

export interface TimedEntry {
  id: string;
  start: string;
  end: string;
}

export function getViewStart(day: Date, view: CalendarView): Date {
  return match(view)
    .with('week', () => getWeekStart(day))
    .with('day', () => getDayStart(day))
    .exhaustive();
}

export function getViewDays(anchor: Date, view: CalendarView): Date[] {
  const start = getViewStart(anchor, view);
  return Array.from({ length: VIEW_DAYS[view] }, (_, index) => addDays(start, index));
}

export function countViewSteps(from: Date, to: Date, view: CalendarView): number {
  return countWholeDays(getViewStart(from, view), getViewStart(to, view)) / VIEW_DAYS[view];
}

export function formatViewHeading(day: Date, view: CalendarView): string {
  const start = getViewStart(day, view);
  return match(view)
    .with('week', () => `${formatDayMonth(start)} – ${formatDayMonth(addDays(start, 6))}`)
    .with('day', () => `${formatWeekday(start)} ${formatDayMonth(start)}`)
    .exhaustive();
}

export interface CascadeOptions {
  now: Date;
  inProgressIds: ReadonlySet<string>;
}

export interface DayItem<T extends TimedEntry> {
  entry: T;
  start: number;
  end: number;
  depth: number;
  isCarriedOver: boolean;
}

export interface PlacedItem<T extends TimedEntry> extends DayItem<T> {
  titleLine: number;
  endLine: number;
  sizerEndLine: number | null;
}

interface HourMark {
  hour: number;
  line: number;
}

export interface PanelLayout<T extends TimedEntry> {
  rows: number[];
  hours: HourMark[];
  nowLine: number | null;
  days: PlacedItem<T>[][];
}

interface ClippedItem<T extends TimedEntry> extends Omit<DayItem<T>, 'depth'> {
  startTime: number;
}

export function getMinuteOfDay(time: number, dayStart: Date): number {
  const minute = Math.round((time - dayStart.getTime()) / MINUTE_MS);
  return Math.min(MINUTES_PER_DAY, Math.max(0, minute));
}

function clipToDay<T extends TimedEntry>(
  entry: T,
  dayStart: Date,
  { now, inProgressIds }: CascadeOptions,
): ClippedItem<T> | null {
  const dayEnd = addDays(dayStart, 1).getTime();
  const startTime = new Date(entry.start).getTime();
  const isInProgress = inProgressIds.has(entry.id);
  const endTime = isInProgress ? Math.max(now.getTime(), startTime) : new Date(entry.end).getTime();
  const start = Math.max(startTime, dayStart.getTime());
  const end = Math.min(endTime, dayEnd);
  if (start >= dayEnd || end < start || (end === start && !isInProgress)) return null;
  return {
    entry,
    start: getMinuteOfDay(start, dayStart),
    end: getMinuteOfDay(end, dayStart),
    isCarriedOver: startTime < dayStart.getTime(),
    startTime,
  };
}

function compareItems<T extends TimedEntry>(a: ClippedItem<T>, b: ClippedItem<T>): number {
  return (
    a.start - b.start ||
    Number(b.isCarriedOver) - Number(a.isCarriedOver) ||
    (a.isCarriedOver ? a.startTime - b.startTime : 0) ||
    b.end - a.end ||
    a.entry.id.localeCompare(b.entry.id)
  );
}

export function layoutDay<T extends TimedEntry>(
  entries: T[],
  dayStart: Date,
  options: CascadeOptions,
): DayItem<T>[] {
  const items = entries
    .map(entry => clipToDay(entry, dayStart, options))
    .filter(item => item !== null)
    .sort(compareItems);
  let going: DayItem<T>[] = [];
  return items.map(({ entry, start, end, isCarriedOver }) => {
    going = going.filter(other => other.end > start || other.start === start);
    const item = { entry, start, end, isCarriedOver, depth: going.length };
    going.push(item);
    return item;
  });
}

function countSameStarts<T extends TimedEntry>(days: DayItem<T>[][]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const items of days) {
    const dayCounts = new Map<number, number>();
    for (const { start } of items) dayCounts.set(start, (dayCounts.get(start) ?? 0) + 1);
    for (const [start, count] of dayCounts)
      counts.set(start, Math.max(count, counts.get(start) ?? 0));
  }
  return counts;
}

function placeDay<T extends TimedEntry>(
  items: DayItem<T>[],
  firstLines: ReadonlyMap<number, number>,
  lastLine: number,
): PlacedItem<T>[] {
  const lineAt = (minute: number) => firstLines.get(minute) ?? lastLine;
  const startsSeen = new Map<number, number>();
  const placed = items.map(item => {
    const offset = startsSeen.get(item.start) ?? 0;
    startsSeen.set(item.start, offset + 1);
    const titleLine = lineAt(item.start) + offset;
    return { ...item, titleLine, endLine: Math.max(lineAt(item.end), titleLine + 1) };
  });
  return placed.map((item, index) => {
    const nextHourLine = lineAt(Math.min(MINUTES_PER_DAY, (Math.floor(item.start / 60) + 1) * 60));
    const limits = [placed.at(index + 1)?.titleLine ?? Infinity, nextHourLine];
    const sizerEndLine = Math.min(...limits);
    return { ...item, sizerEndLine: sizerEndLine < item.endLine ? sizerEndLine : null };
  });
}

export function layoutPanel<T extends TimedEntry>(
  days: DayItem<T>[][],
  hourHeight: number,
  nowMinute: number | null,
): PanelLayout<T> {
  const sameStarts = countSameStarts(days);
  const hours = Array.from({ length: 24 }, (_, hour) => hour * 60);
  const boundaries = [
    ...new Set([
      MINUTES_PER_DAY,
      ...hours,
      ...days.flatMap(items => items.flatMap(({ start, end }) => [start, end])),
      ...(nowMinute === null ? [] : [nowMinute]),
    ]),
  ].sort((a, b) => a - b);
  const rows: number[] = [];
  const firstLines = new Map<number, number>();
  boundaries.forEach((minute, index) => {
    firstLines.set(minute, rows.length + 1);
    const next = boundaries.at(index + 1);
    if (next === undefined) return;
    for (let extra = 1; extra < (sameStarts.get(minute) ?? 1); extra++) rows.push(0);
    rows.push(((next - minute) * hourHeight) / 60);
  });
  const lineAt = (minute: number) => firstLines.get(minute) ?? rows.length + 1;
  return {
    rows,
    hours: hours.map(minute => ({ hour: minute / 60, line: lineAt(minute) })),
    nowLine: nowMinute === null ? null : lineAt(nowMinute),
    days: days.map(items => placeDay(items, firstLines, rows.length + 1)),
  };
}
