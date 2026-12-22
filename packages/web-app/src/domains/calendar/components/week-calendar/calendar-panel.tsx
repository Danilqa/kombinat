import { Cascade, cn, type CascadeVariant } from 'design-system';
import { Box } from 'design-system/primitives';
import type { CalendarEntry } from 'domains/calendar/types';
import { getCalendarEntryOverlapLabel } from 'domains/calendar/utils';
import { checkIsSameDay, checkIsWeekend } from 'utils/date-time';
import { CalendarBlock } from './calendar-block';
import {
  getMinuteOfDay,
  getViewDays,
  layoutDay,
  layoutPanel,
  type CalendarView,
} from './calendar-layout';
import { checkIsInProgress } from './in-progress';

const HOUR_HEIGHTS: Record<CascadeVariant, number> = { compact: 48, wide: 60, touch: 60 };

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

interface CalendarPanelProps {
  anchorTime: number;
  view: CalendarView;
  entries: CalendarEntry[];
  now: Date;
  isCurrent: boolean;
  isHighlightingOverlaps: boolean;
  variant: CascadeVariant;
}

export function CalendarPanel({
  anchorTime,
  view,
  entries,
  now,
  isCurrent,
  isHighlightingOverlaps,
  variant,
}: CalendarPanelProps) {
  const routinesById = new Map(entries.map(entry => [entry.id, entry.routine]));
  const days = getViewDays(new Date(anchorTime), view);
  const today = days.find(day => checkIsSameDay(day, now));
  const inProgressIds = new Set(entries.filter(checkIsInProgress).map(entry => entry.id));
  const layout = layoutPanel(
    days.map(day => layoutDay(entries, day, { now, inProgressIds })),
    HOUR_HEIGHTS[variant],
    today === undefined ? null : getMinuteOfDay(now.getTime(), today),
  );
  return (
    <Box
      inert={!isCurrent}
      aria-hidden={!isCurrent || undefined}
      className={cn('w-full shrink-0 snap-center snap-always', !isCurrent && 'h-0')}
    >
      <Cascade.Root
        variant={variant}
        days={days.length}
        rows={layout.rows}
        style={isCurrent ? undefined : { contentVisibility: 'auto' }}
      >
        {days.map((day, column) => (
          <Cascade.Day key={day.toISOString()} column={column} isShaded={checkIsWeekend(day)} />
        ))}
        {layout.hours.map(({ hour, line }) => (
          <Cascade.Hour key={hour} line={line} label={formatHour(hour)} />
        ))}
        {layout.days.map((items, column) =>
          items.map(item => (
            <CalendarBlock
              key={`${column}:${item.entry.id}`}
              item={item}
              column={column}
              variant={variant}
              now={now}
              overlapLabel={
                isHighlightingOverlaps
                  ? getCalendarEntryOverlapLabel(item.entry, routinesById)
                  : null
              }
            />
          )),
        )}
        {layout.nowLine !== null && today !== undefined && (
          <Cascade.Now line={layout.nowLine} column={days.indexOf(today)} />
        )}
      </Cascade.Root>
    </Box>
  );
}
