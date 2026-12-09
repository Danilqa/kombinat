export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

const absoluteFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const shortFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const dayTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const timestampFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const clockFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
});

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });

const weekdayFormatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });

const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });

interface RelativeUnit {
  unit: Intl.RelativeTimeFormatUnit;
  seconds: number;
}

const SECOND: RelativeUnit = { unit: 'second', seconds: 1 };

const relativeUnits: RelativeUnit[] = [
  { unit: 'year', seconds: 365 * 24 * 3600 },
  { unit: 'month', seconds: 30 * 24 * 3600 },
  { unit: 'week', seconds: 7 * 24 * 3600 },
  { unit: 'day', seconds: 24 * 3600 },
  { unit: 'hour', seconds: 3600 },
  { unit: 'minute', seconds: 60 },
  SECOND,
];

export function formatAbsolute(iso: string): string {
  return absoluteFormatter.format(new Date(iso));
}

export function formatClock(date: Date): string {
  return clockFormatter.format(date);
}

export function formatDayMonth(date: Date): string {
  return `${date.getDate()} ${monthFormatter.format(date)}`;
}

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatWeekday(date: Date): string {
  return weekdayFormatter.format(date);
}

export function formatShort(iso: string): string {
  return shortFormatter.format(new Date(iso));
}

export function formatDayTime(iso: string): string {
  return dayTimeFormatter.format(new Date(iso));
}

// Today's times need only the clock. A weekly limit can reset on another day.
export function formatClockOrDayTime(iso: string, now: number = Date.now()): string {
  const date = new Date(iso);
  return checkIsSameDay(date, new Date(now)) ? formatClock(date) : formatDayTime(iso);
}

export function formatTimestamp(iso: string): string {
  return timestampFormatter.format(new Date(iso));
}

export function formatRelative(iso: string, now: number = Date.now()): string {
  const diffSeconds = (new Date(iso).getTime() - now) / 1000;
  const absSeconds = Math.abs(diffSeconds);
  if (absSeconds < 10) return 'just now';
  const { unit, seconds } =
    relativeUnits.find(candidate => absSeconds >= candidate.seconds) ?? SECOND;
  const count = diffSeconds / seconds;
  // The past counts whole units, so "1 min. ago" agrees with the 1m 50s duration next to it.
  return relativeFormatter.format(count < 0 ? Math.trunc(count) : Math.round(count), unit);
}

// "45s", "5m", "3h 5m", "13h", "2d": short enough for a list column.
export function formatSpan(ms: number): string {
  const seconds = Math.floor(Math.abs(ms) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 10) return minutes % 60 ? `${hours}h ${minutes % 60}m` : `${hours}h`;
  if (hours < 48) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function formatRelativeCompact(iso: string | null, now: number = Date.now()): string {
  if (!iso) return '-';
  const diff = new Date(iso).getTime() - now;
  if (Math.abs(diff) < 10_000) return 'now';
  return diff > 0 ? `in ${formatSpan(diff)}` : `${formatSpan(diff)} ago`;
}

export function formatDuration(ms: number | null): string {
  if (ms === null) return '-';
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) return `${minutes}m ${seconds}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function toLocalDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseLocalDate(date: string): Date {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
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

export function checkIsSameDay(a: Date, b: Date): boolean {
  return getDayStart(a).getTime() === getDayStart(b).getTime();
}

export function checkIsWeekend(day: Date): boolean {
  return day.getDay() === 0 || day.getDay() === 6;
}

// Rounded, so a day that is 23 or 25 hours long around a clock change still counts as one.
export function countWholeDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function getDayWindowStart(now: Date, days: number): Date {
  return addDays(now, 1 - days);
}

// Today and the days before it, oldest first, in the local time zone.
export function listDayWindowDates(now: Date, days: number): string[] {
  const start = getDayWindowStart(now, days);
  return Array.from({ length: days }, (_, index) => toLocalDate(addDays(start, index)));
}
