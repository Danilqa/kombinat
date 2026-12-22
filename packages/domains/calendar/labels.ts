import { P, match } from 'ts-pattern';

import { MINUTE_MS } from 'utils/date-time';

import { getRunStatusLabel } from '../run/status';
import type { CalendarEntry } from './types';

export function formatCalendarLength(minutes: number): string {
  if (minutes < 1) return '<1 min';
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function formatEstimatedLength(minutes: number): string {
  return `est. ~${formatCalendarLength(minutes)}`;
}

export function getCalendarEntryMinutes(entry: CalendarEntry, end: Date): number {
  return (end.getTime() - new Date(entry.start).getTime()) / MINUTE_MS;
}

export function getCalendarEntryLength(entry: CalendarEntry, now: Date): string | null {
  return match(entry)
    .with({ kind: 'planned' }, planned =>
      formatEstimatedLength(getCalendarEntryMinutes(planned, new Date(planned.end))),
    )
    .with({ kind: 'run', status: 'running' }, () => null)
    .with({ kind: 'run', status: P.union('waiting', 'retrying') }, run =>
      formatCalendarLength(getCalendarEntryMinutes(run, now)),
    )
    .with({ kind: 'run' }, run =>
      formatCalendarLength(getCalendarEntryMinutes(run, new Date(run.end))),
    )
    .exhaustive();
}

export function getCalendarEntryState(entry: CalendarEntry, now: Date): string | null {
  return match(entry)
    .with({ kind: 'planned', estimated: true }, () => null)
    .with({ kind: 'planned', estimated: false }, () => 'No past runs')
    .with({ kind: 'run', status: 'succeeded' }, () => null)
    .with(
      { kind: 'run', status: 'running' },
      run => `Running, ${formatCalendarLength(getCalendarEntryMinutes(run, now))} so far`,
    )
    .with({ kind: 'run' }, run => getRunStatusLabel(run.status))
    .exhaustive();
}
