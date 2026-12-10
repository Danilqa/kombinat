import { Box, Text, HStack } from 'design-system/primitives';
import type { PlanEstimate } from 'domains/calendar/types';
import { formatCount } from 'utils/number-format';
import { RoutineLink } from './routine-link';
import { formatWeekTime } from './week-time';

const SHOWN_WAITING_RUNS = 5;

interface WaitingRunsProps {
  estimate: PlanEstimate;
}

export function WaitingRuns({ estimate }: WaitingRunsProps) {
  const shown = estimate.waitingRuns.slice(0, SHOWN_WAITING_RUNS);
  const hiddenCount = estimate.waitingRunCount - shown.length;
  return (
    <Box as="section" className="min-w-0 space-y-2">
      <Text as="h3" variant="body-sm" weight="medium" tone="fg">
        {formatCount(estimate.waitingRunCount, 'planned run')} would wait for the reset
      </Text>
      <Box as="ul" className="space-y-1.5">
        {shown.map(run => (
          <HStack
            key={`${run.routine}:${run.start}`}
            as="li"
            align="baseline"
            gap="3"
            className="min-w-0"
          >
            <Text
              dateTime={run.start}
              as="time"
              variant="body-sm"
              tone="muted"
              isNumeric
              className="w-20 shrink-0"
            >
              {formatWeekTime(run.start)}
            </Text>
            <RoutineLink routine={run.routine} />
          </HStack>
        ))}
      </Box>
      {hiddenCount > 0 && (
        <Text as="p" variant="body-sm" tone="muted">
          and {hiddenCount} more
        </Text>
      )}
    </Box>
  );
}
