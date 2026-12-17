import type { RefObject } from 'react';
import { Card, SectionHeader } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import type { RoutineName } from 'domains/routine/ids';
import type { OneTimeRun } from 'domains/scheduler/types';
import { formatCount } from 'utils/number-format';
import { OneTimeRunsTable } from './one-time-runs-table';

interface OneTimeRunsNoteProps {
  count: number;
}

// Phones drop the middle, so the note stays on the heading's line.
function OneTimeRunsNote({ count }: OneTimeRunsNoteProps) {
  return (
    <SectionHeader.Aside>
      {formatCount(count, 'run')}, <Text className="max-sm:hidden">kept on this machine, </Text>
      not in git
    </SectionHeader.Aside>
  );
}

interface OneTimeRunsSectionProps {
  routine: RoutineName;
  oneTimeRuns: OneTimeRun[];
  runNowRef: RefObject<HTMLButtonElement | null>;
}

export function OneTimeRunsSection({ routine, oneTimeRuns, runNowRef }: OneTimeRunsSectionProps) {
  if (oneTimeRuns.length === 0) return null;
  return (
    <Box as="section">
      <SectionHeader.Root aside={<OneTimeRunsNote count={oneTimeRuns.length} />}>
        Scheduled once
      </SectionHeader.Root>
      <Card.Root surface="sunken" className="overflow-visible">
        <OneTimeRunsTable routine={routine} oneTimeRuns={oneTimeRuns} runNowRef={runNowRef} />
      </Card.Root>
    </Box>
  );
}
