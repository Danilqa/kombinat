import { cn } from 'design-system';
import { Box, Grid } from 'design-system/primitives';
import type { CalendarEntryId } from 'domains/calendar/ids';
import type { CalendarEntry } from 'domains/calendar/types';
import { getCalendarEntryOverlapLabel } from 'domains/calendar/utils';
import type { RoutineName } from 'domains/routine/ids';
import { checkIsSameDay, checkIsWeekend } from 'utils/date-time';
import { CalendarBlock } from './calendar-block';
import { getLengthForMinutes, getMinutesIntoDay, layoutDay } from './calendar-layout';

interface CurrentTimeLineProps {
  now: Date;
  dayStart: Date;
}

function CurrentTimeLine({ now, dayStart }: CurrentTimeLineProps) {
  return (
    <Box
      aria-hidden
      surface="warning"
      className="pointer-events-none absolute inset-x-0 z-marker h-0.5"
      style={{ top: `calc(${getLengthForMinutes(getMinutesIntoDay(now, dayStart))} - 1px)` }}
    >
      <Box as="span" radius="full" surface="warning" className="absolute -top-0.75 left-0 size-2" />
    </Box>
  );
}

interface DayColumnProps {
  dayTime: number;
  entries: CalendarEntry[];
  now: Date | null;
  routinesById: Map<CalendarEntryId, RoutineName> | null;
  isDetailed: boolean;
}

// A day gets the time only when it is today, so the other days keep their blocks as the clock ticks.
function DayColumn({ dayTime, entries, now, routinesById, isDetailed }: DayColumnProps) {
  const day = new Date(dayTime);
  const positioned = layoutDay(entries, day);
  return (
    <Box
      borderSide="left"
      border="faint"
      surface={checkIsWeekend(day) ? 'hover' : undefined}
      className="relative"
      style={{
        backgroundImage: `linear-gradient(to bottom, var(--line-faint) 1px, transparent 1px)`,
        backgroundSize: '100% var(--hour-height)',
      }}
    >
      {/* One fade per day when its runs arrive, not hundreds of block fades at once. */}
      {positioned.length > 0 && (
        <Box className="absolute inset-0 z-raised animate-in duration-sm ease-out-quint fade-in">
          {positioned.map(item => (
            <CalendarBlock
              key={item.entry.id}
              positioned={item}
              overlapLabel={routinesById && getCalendarEntryOverlapLabel(item.entry, routinesById)}
              isDetailed={isDetailed}
            />
          ))}
        </Box>
      )}
      {now && <CurrentTimeLine now={now} dayStart={day} />}
    </Box>
  );
}

interface CalendarPanelProps {
  days: Date[];
  entries: CalendarEntry[];
  now: Date;
  isCurrent: boolean;
  isHighlightingOverlaps: boolean;
  isDetailed: boolean;
}

export function CalendarPanel({
  days,
  entries,
  now,
  isCurrent,
  isHighlightingOverlaps,
  isDetailed,
}: CalendarPanelProps) {
  const routinesById = new Map(entries.map(entry => [entry.id, entry.routine]));
  return (
    <Grid
      inert={!isCurrent}
      aria-hidden={!isCurrent || undefined}
      className={cn(
        'size-full shrink-0 snap-center snap-always',
        days.length === 1 ? 'grid-cols-1' : 'grid-cols-7',
      )}
    >
      {days.map(day => (
        <DayColumn
          key={day.toISOString()}
          dayTime={day.getTime()}
          entries={entries}
          now={checkIsSameDay(day, now) ? now : null}
          routinesById={isHighlightingOverlaps ? routinesById : null}
          isDetailed={isDetailed}
        />
      ))}
    </Grid>
  );
}
