import { Link } from 'react-router';
import { Badge, RelativeTime } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import type { RoutineSummary } from 'domains/routine/types';
import { getSkipReasonLabel } from 'domains/scheduler/utils';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { getRoutineQueuePath, getRunPath } from '@web-app/paths';

interface LastRunCellProps {
  routine: RoutineSummary;
}

export function LastRunCell({ routine }: LastRunCellProps) {
  const { lastRun, lastSkip } = routine;
  return (
    <Box className="space-y-1">
      <HStack align="start" gap="1.5">
        {lastRun ? (
          <Link
            to={getRunPath(lastRun.routine, lastRun.id)}
            className="flex flex-col items-start gap-1"
          >
            <RunStatusBadge run={lastRun} />
            <Text variant="body-sm" tone="muted" isNumeric>
              <RelativeTime iso={lastRun.startedAt} />
            </Text>
          </Link>
        ) : (
          <Text tone="muted">Never run</Text>
        )}
        {routine.queueLength > 0 && (
          <Badge asChild size="medium">
            <Box
              asChild
              hoverTone="fg"
              hoverEffect="brighten"
              className="transition-[color,filter]"
            >
              <Link to={getRoutineQueuePath(routine.name)}>
                {routine.queueLength} queued
                <Text className="sr-only"> for {routine.name}</Text>
              </Link>
            </Box>
          </Badge>
        )}
      </HStack>
      {lastSkip && (
        <Text as="div" variant="body-sm" tone="muted">
          Skipped <RelativeTime iso={lastSkip.at} /> ({getSkipReasonLabel(lastSkip.reason)})
        </Text>
      )}
    </Box>
  );
}
