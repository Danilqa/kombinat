const MINUTE_MS = 60_000;

export function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * MINUTE_MS).toISOString();
}

function todayAt(hour: number, minute = 0): string {
  const today = new Date();
  today.setUTCHours(hour, minute, 0, 0);
  return today.toISOString();
}

function formatDay(date: Date): string {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
  return `${weekday} ${date.getUTCDate()}`;
}

export const time = { minutesAgo, todayAt, formatDay };
