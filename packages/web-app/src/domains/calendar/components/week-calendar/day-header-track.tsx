import type { Ref } from 'react';
import { cn } from 'design-system';
import { Box, Grid, HStack } from 'design-system/primitives';
import { checkIsSameDay } from 'utils/date-time';
import { getViewDays, type CalendarView } from './calendar-layout';
import { DayHeader } from './day-header';

const VIEW_GRID_CLASS_NAMES: Record<CalendarView, string> = {
  week: 'grid-cols-7',
  day: 'grid-cols-1',
};

interface DayHeaderTrackProps {
  panelAnchors: Date[];
  panelRadius: number;
  view: CalendarView;
  now: Date;
  trackRef: Ref<HTMLDivElement>;
}

export function DayHeaderTrack({
  panelAnchors,
  panelRadius,
  view,
  now,
  trackRef,
}: DayHeaderTrackProps) {
  return (
    <Box className="pr-2">
      <Box className="overflow-hidden">
        <HStack ref={trackRef}>
          {panelAnchors.map((anchor, index) => (
            <HStack
              key={anchor.toISOString()}
              aria-hidden={index !== panelRadius || undefined}
              className="w-full shrink-0"
            >
              <Box className="w-14 shrink-0" />
              <Grid className={cn('min-w-0 flex-1', VIEW_GRID_CLASS_NAMES[view])}>
                {getViewDays(anchor, view).map(day => (
                  <DayHeader key={day.toISOString()} day={day} isToday={checkIsSameDay(day, now)} />
                ))}
              </Grid>
            </HStack>
          ))}
        </HStack>
      </Box>
    </Box>
  );
}
