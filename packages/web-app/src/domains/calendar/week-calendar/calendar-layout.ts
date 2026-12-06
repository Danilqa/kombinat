import { match } from 'ts-pattern';
import { formatClock, formatDayMonth, formatWeekday } from 'utils/date-time';

export const MINUTES_PER_DAY = 24 * 60;
export const MIN_BLOCK_MINUTES = 25;

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

export type CalendarView = 'week' | 'day';

export const VIEW_DAYS: Record<CalendarView, number> = { week: 7, day: 1 };

export interface TimedEntry {
  id: string;
  start: string;
  end: string;
}

export interface PositionedEntry<T extends TimedEntry> {
  entry: T;
  top: number;
  height: number;
  left: number;
  width: number;
}

interface Placement<T extends TimedEntry> {
  entry: T;
  top: number;
  height: number;
  column: number;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function getDayStart(date: Date): Date {
  return addDays(date, 0);
}

export function getWeekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function getWeekStart(date: Date): Date {
  return addDays(date, -getWeekdayIndex(date));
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

// Rounded, so a day that is 23 or 25 hours long around a clock change still counts as one.
export function countWholeDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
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

export function formatTimeRange(entry: TimedEntry): string {
  return `${formatClock(new Date(entry.start))}–${formatClock(new Date(entry.end))}`;
}

export function checkIsSameDay(a: Date, b: Date): boolean {
  return getDayStart(a).getTime() === getDayStart(b).getTime();
}

export function checkIsWeekend(day: Date): boolean {
  return day.getDay() === 0 || day.getDay() === 6;
}

export function getMinutesIntoDay(time: Date, dayStart: Date): number {
  return (time.getTime() - dayStart.getTime()) / MINUTE_MS;
}

export function getLengthForMinutes(minutes: number): string {
  return `calc(var(--hour-height) * ${minutes / 60})`;
}

function placeInDay<T extends TimedEntry>(
  entry: T,
  dayStart: Date,
  dayEnd: Date,
): Omit<Placement<T>, 'column'> | null {
  const start = Math.max(new Date(entry.start).getTime(), dayStart.getTime());
  const end = Math.min(new Date(entry.end).getTime(), dayEnd.getTime());
  if (end <= start) return null;
  const height = Math.max(MIN_BLOCK_MINUTES, (end - start) / MINUTE_MS);
  const top = Math.min(getMinutesIntoDay(new Date(start), dayStart), MINUTES_PER_DAY - height);
  return { entry, top, height };
}

function assignColumns<T extends TimedEntry>(
  cluster: Array<Omit<Placement<T>, 'column'>>,
): Array<PositionedEntry<T>> {
  const columnBottoms: number[] = [];
  const placements = cluster.map(item => {
    const freeColumn = columnBottoms.findIndex(bottom => bottom <= item.top);
    const column = freeColumn === -1 ? columnBottoms.length : freeColumn;
    columnBottoms[column] = item.top + item.height;
    return { ...item, column };
  });
  const columns = columnBottoms.length;
  return placements.map(({ entry, top, height, column }) => ({
    entry,
    top,
    height,
    left: column / columns,
    width: 1 / columns,
  }));
}

export function layoutDay<T extends TimedEntry>(
  entries: T[],
  dayStart: Date,
): Array<PositionedEntry<T>> {
  const dayEnd = addDays(dayStart, 1);
  const items = entries
    .map(entry => placeInDay(entry, dayStart, dayEnd))
    .filter(item => item !== null)
    .sort((a, b) => a.top - b.top || b.height - a.height);
  const clusters: Array<typeof items> = [];
  let clusterBottom = -Infinity;
  for (const item of items) {
    const isNewCluster = item.top >= clusterBottom;
    const current = clusters.at(-1);
    if (isNewCluster || current === undefined) clusters.push([item]);
    else current.push(item);
    clusterBottom = isNewCluster
      ? item.top + item.height
      : Math.max(clusterBottom, item.top + item.height);
  }
  return clusters.flatMap(cluster => assignColumns(cluster));
}
