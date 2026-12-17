import { Link } from 'react-router';
import { Card, EmptyState, SectionHeader, Table } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import type { Insights, InsightsRoutine } from 'domains/insights/types';
import { formatTokens } from 'domains/run/tokens';
import { formatDuration } from 'utils/date-time';
import { formatShare } from 'utils/number-format';
import { useRowLink } from '@web-app/hooks';
import { getRoutinePath } from '@web-app/paths';

interface ShareBarProps {
  share: number;
}

function ShareBar({ share }: ShareBarProps) {
  return (
    <Box aria-hidden="true" radius="full" surface="line" className="mt-1.5 h-1 w-full max-w-48">
      <Box
        radius="full"
        surface="fg-faint"
        className="h-full"
        style={{ width: share === 0 ? 0 : `max(${share * 100}%, 2px)` }}
      />
    </Box>
  );
}

interface RoutineRowProps {
  routine: InsightsRoutine;
}

function RoutineRow({ routine }: RoutineRowProps) {
  const getRowClickHandler = useRowLink();
  const path = getRoutinePath(routine.routine);
  return (
    <Table.Row onClick={getRowClickHandler(path)}>
      <Table.Cell className="w-full max-w-0">
        <Text asChild hasHoverUnderline weight="medium" className="block truncate">
          <Link
            to={path}

            title={routine.routine}
          >
            {routine.routine}
          </Link>
        </Text>
        <ShareBar share={routine.share} />
      </Table.Cell>
      <Table.Cell align="end">
        {routine.tokens === null ? '-' : formatTokens(routine.tokens)}
      </Table.Cell>
      <Table.Cell align="end" tone="secondary" className="max-sm:hidden">
        {routine.tokens === null ? '-' : formatShare(routine.share)}
      </Table.Cell>
      <Table.Cell align="end">{routine.runs}</Table.Cell>
      <Table.Cell align="end" tone={routine.failed > 0 ? 'negative' : 'secondary'}>
        {routine.failed}
      </Table.Cell>
      <Table.Cell align="end" tone="secondary" className="max-md:hidden">
        {formatDuration(routine.averageRunMs)}
      </Table.Cell>
    </Table.Row>
  );
}

interface InsightsRoutinesSectionProps {
  insights: Insights;
}

export function InsightsRoutinesSection({ insights }: InsightsRoutinesSectionProps) {
  const { routines, days } = insights;
  return (
    <Box as="section">
      <SectionHeader.Root>Routines by tokens</SectionHeader.Root>
      <Card.Root surface="sunken" className="overflow-visible">
        {routines.length === 0 ? (
          <EmptyState>
            No runs in the last {days} days. Run a routine with Run now to see it here.
          </EmptyState>
        ) : (
          <Table.Root>
            <Table.Header>
              <Table.Row>
                <Table.Head count={routines.length}>Routine</Table.Head>
                <Table.Head align="end">Tokens</Table.Head>
                <Table.Head align="end" className="max-sm:hidden">
                  Share
                </Table.Head>
                <Table.Head align="end">Runs</Table.Head>
                <Table.Head align="end">Failed</Table.Head>
                <Table.Head align="end" className="max-md:hidden">
                  Average run time
                </Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {routines.map(routine => (
                <RoutineRow key={routine.routine} routine={routine} />
              ))}
            </Table.Body>
          </Table.Root>
        )}
      </Card.Root>
    </Box>
  );
}
