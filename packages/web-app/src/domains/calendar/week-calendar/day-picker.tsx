import { Box, Grid } from 'design-system/primitives';
import { checkIsSameDay } from './calendar-layout';
import { DayHeader } from './day-header';

interface DayPickerProps {
  days: Date[];
  selectedIndex: number;
  now: Date;
  onSelect: (index: number) => void;
}

export function DayPicker({ days, selectedIndex, now, onSelect }: DayPickerProps) {
  return (
    <Grid gap="1" className="grid-cols-7 px-2 py-1 sm:hidden">
      {days.map((day, index) => {
        const isToday = checkIsSameDay(day, now);
        const isSelected = index === selectedIndex;
        return (
          <Box
            as="button"
            key={day.toISOString()}
            type="button"
            aria-pressed={isSelected}
            aria-current={isToday ? 'date' : undefined}
            onClick={() => onSelect(index)}
            radius="lg"
            surface={isSelected ? 'overlay' : undefined}
            hoverSurface={isSelected ? undefined : 'hover'}
            className="transition-colors"
          >
            <DayHeader day={day} isToday={isToday} />
          </Box>
        );
      })}
    </Grid>
  );
}
