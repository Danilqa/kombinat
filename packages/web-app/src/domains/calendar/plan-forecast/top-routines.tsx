import { Box, Text, Grid } from 'design-system/primitives';
import type { RoutineForecast } from 'domains/calendar/types';
import { formatAddedShare, formatCount } from 'utils/number-format';
import { RoutineLink } from './routine-link';

const SHOWN_ROUTINES = 5;

interface TopRoutinesProps {
  routines: RoutineForecast[];
}

export function TopRoutines({ routines }: TopRoutinesProps) {
  const shown = routines.slice(0, SHOWN_ROUTINES);
  const largest = shown[0]?.ratio ?? 0;
  return (
    <Box as="section" className="min-w-0 space-y-2">
      <Text as="h3" variant="body-sm" weight="medium" tone="fg">
        Most of the forecast
      </Text>
      <Box as="ul" className="space-y-2">
        {shown.map(routine => (
          <Grid key={routine.routine} as="li" gapX="3" className="grid-cols-fill-fit">
            <RoutineLink routine={routine.routine} />
            <Text variant="body-sm" tone="secondary" isNumeric>
              {formatAddedShare(routine.ratio)} · {formatCount(routine.runs, 'run')}
            </Text>
            <Box
              aria-hidden="true"
              as="span"
              radius="full"
              surface="line"
              className="col-span-2 mt-1 h-1"
            >
              <Box
                as="span"
                radius="full"
                surface="fg-faint"
                className="block h-full"
                style={{ width: largest === 0 ? 0 : `${(routine.ratio / largest) * 100}%` }}
              />
            </Box>
          </Grid>
        ))}
      </Box>
    </Box>
  );
}
