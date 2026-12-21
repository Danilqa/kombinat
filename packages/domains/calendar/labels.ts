import { match } from 'ts-pattern';

import { MINUTE_MS } from 'utils/date-time';

import { getRunStatusLabel } from '../run/status';
import type { CalendarEntry } from './types';

export function formatCalendarLength(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function getCalendarEntryState(entry: CalendarEntry, now: Date): string | null {
  return match(entry)
    .with({ kind: 'planned', estimated: true }, () => null)
    .with({ kind: 'planned', estimated: false }, () => 'No past runs')
    .with({ kind: 'run', status: 'succeeded' }, () => null)
    .with({ kind: 'run', status: 'running' }, run => {
      const minutes = (now.getTime() - new Date(run.start).getTime()) / MINUTE_MS;
      return `Running, ${formatCalendarLength(minutes)} so far`;
    })
    .with({ kind: 'run' }, run => getRunStatusLabel(run.status))
    .exhaustive();
}
