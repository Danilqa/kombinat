import { Link } from 'react-router';
import type { ComponentProps } from 'react';
import { EmptyState, RelativeTime, Table } from 'design-system';
import { Text, VStack } from 'design-system/primitives';
import { getTriggerLabel } from 'domains/run/status';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { RunRecord } from 'domains/run/types';
import { formatDayTime } from 'utils/date-time';
import { useRowLink } from '@web-app/hooks';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { BlockedBadge } from '../blocked-badge';
import { RunDuration } from '../run-duration';
import { RunStatusBadge } from '../run-status-badge';

interface RunsTableProps {
  runs: RunRecord[];
  total: number;
  hasRoutineColumn: boolean;
  isFiltered: boolean;
  onEndReached: () => void;
}

type ColumnSize = Pick<ComponentProps<typeof Table.Head>, 'width' | 'phoneWidth'>;

interface ColumnWidths {
  table: string;
  routine: ColumnSize;
  status: ColumnSize;
  run: ColumnSize;
  trigger: ColumnSize;
  started: ColumnSize;
  duration: ColumnSize;
  turns: ColumnSize;
  tokens: ColumnSize;
}

// Phones give every column a share. The min width grows by the Tokens column's, which keeps the others as wide as before.
const ALL_RUNS_WIDTHS: ColumnWidths = {
  table: 'min-w-210',
  routine: { phoneWidth: '20%' },
  // Room for the longest status, Waiting for limit, beside the routine on a phone.
  status: { width: '16%', phoneWidth: '20%' },
  run: { width: '21%', phoneWidth: '25%' },
  trigger: { width: '10%' },
  started: { width: '13%', phoneWidth: '16%' },
  duration: { width: '9%', phoneWidth: '11%' },
  turns: { width: '7%', phoneWidth: '8%' },
  tokens: { width: '9%', phoneWidth: '10.5%' },
};

const ROUTINE_RUNS_WIDTHS: ColumnWidths = {
  table: 'min-w-210 sm:min-w-190',
  routine: {},
  status: { width: '16%' },
  run: { width: '25%' },
  trigger: { width: '12%' },
  started: { width: '13%', phoneWidth: '16%' },
  duration: { width: '11%' },
  turns: { width: '8%' },
  tokens: { width: '15%', phoneWidth: '8%' },
};

export function RunsTable({
  runs,
  total,
  hasRoutineColumn,
  isFiltered,
  onEndReached,
}: RunsTableProps) {
  const getRowClickHandler = useRowLink();
  if (runs.length === 0 && isFiltered) return <EmptyState>No runs match these filters.</EmptyState>;
  if (runs.length === 0) {
    return <EmptyState>No runs yet. They show up here as soon as they start.</EmptyState>;
  }
  const widths = hasRoutineColumn ? ALL_RUNS_WIDTHS : ROUTINE_RUNS_WIDTHS;
  return (
    <Table.VirtualRoot
      className={widths.table}
      data={runs}
      totalCount={total}
      onEndReached={onEndReached}
      header={
        <Table.Row>
          {hasRoutineColumn && <Table.Head {...widths.routine}>Routine</Table.Head>}
          <Table.Head {...widths.status}>Status</Table.Head>
          <Table.Head {...widths.run}>Run</Table.Head>
          <Table.Head {...widths.trigger} className="max-sm:hidden">
            Trigger
          </Table.Head>
          <Table.Head {...widths.started}>Started</Table.Head>
          <Table.Head align="end" {...widths.duration}>
            Duration
          </Table.Head>
          <Table.Head align="end" {...widths.turns}>
            Turns
          </Table.Head>
          <Table.Head align="end" {...widths.tokens}>
            Tokens
          </Table.Head>
        </Table.Row>
      }
      computeItemKey={run => `${run.routine}/${run.id}`}
      getRowProps={run => ({
        onClick: getRowClickHandler(getRunPath(run.routine, run.id)),
      })}
      renderCells={run => (
        <>
          {hasRoutineColumn && (
            <Table.Cell className="truncate">
              <Text asChild hasHoverUnderline variant="body" weight="medium" tone="fg">
                <Link to={getRoutinePath(run.routine)} title={run.routine}>
                  {run.routine}
                </Link>
              </Text>
            </Table.Cell>
          )}
          <Table.Cell>
            <VStack as="span" align="start" gap="1">
              <RunStatusBadge run={run} />
              {run.blockedActions.length > 0 && <BlockedBadge count={run.blockedActions.length} />}
            </VStack>
          </Table.Cell>
          <Table.Cell>
            <Text
              asChild
              font="mono"
              variant="body-sm"
              hasHoverUnderline
              tone={hasRoutineColumn ? 'secondary' : 'fg'}
              hoverTone={hasRoutineColumn ? 'fg' : undefined}
              className="transition-colors"
            >
              <Link to={getRunPath(run.routine, run.id)}>{run.id}</Link>
            </Text>
          </Table.Cell>
          <Table.Cell tone="secondary" className="max-sm:hidden">
            {getTriggerLabel(run.trigger)}
          </Table.Cell>
          <Table.Cell tone="secondary">
            <RelativeTime iso={run.startedAt} className="block w-fit" />
            <Text aria-hidden="true" variant="body-sm" tone="muted" isNumeric className="block">
              {formatDayTime(run.startedAt)}
            </Text>
          </Table.Cell>
          <Table.Cell align="end">
            <RunDuration run={run} />
          </Table.Cell>
          <Table.Cell align="end">{run.numTurns ?? '-'}</Table.Cell>
          <Table.Cell align="end">
            {run.tokens === null ? '-' : formatTokens(getTokenTotal(run.tokens))}
          </Table.Cell>
        </>
      )}
    />
  );
}
