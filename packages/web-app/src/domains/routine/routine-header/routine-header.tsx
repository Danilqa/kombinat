import { PageHeader } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { RoutineDetail } from 'domains/routine/types';
import { RoutineBadges } from '../routine-badges';

interface RoutineHeaderProps {
  name: RoutineName;
  routine: RoutineDetail | undefined;
}

// The title comes from the route, so the page has its heading while loading and on errors too.
export function RoutineHeader({ name, routine }: RoutineHeaderProps) {
  return (
    <Box as="header" className="mb-6 min-w-0 space-y-3">
      <Box className="space-y-1">
        <PageHeader.Title>{name}</PageHeader.Title>
        {routine?.description && (
          <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
            {routine.description}
          </Text>
        )}
      </Box>
      {routine && <RoutineBadges routine={routine} />}
    </Box>
  );
}
