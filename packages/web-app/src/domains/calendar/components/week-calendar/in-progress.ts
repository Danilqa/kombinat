import { P, isMatching } from 'ts-pattern';
import type { CalendarEntry } from 'domains/calendar/types';

export function checkIsInProgress(entry: CalendarEntry): boolean {
  return isMatching({ kind: 'run', status: P.union('running', 'waiting', 'retrying') }, entry);
}
