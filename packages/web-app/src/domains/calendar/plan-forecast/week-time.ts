import { formatClock, formatWeekday } from 'utils/date-time';

export function formatWeekTime(iso: string): string {
  const date = new Date(iso);
  return `${formatWeekday(date)} ${formatClock(date)}`;
}
