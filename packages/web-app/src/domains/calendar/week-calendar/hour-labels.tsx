import { Box, Text } from 'design-system/primitives';
import { getLengthForMinutes } from './calendar-layout';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function HourLabels() {
  return (
    <Box className="relative w-12 shrink-0 sm:w-14">
      {HOURS.map(hour => (
        <Text
          key={hour}
          variant="caption"
          weight="normal"
          tone="muted"
          isNumeric
          className="absolute right-2 -translate-y-1/2"
          style={{ top: getLengthForMinutes(hour * 60) }}
        >
          {formatHour(hour)}
        </Text>
      ))}
    </Box>
  );
}
