import { Link } from 'react-router';
import { Badge, EmptyState, RelativeTime, Table } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { listAccounts } from 'domains/agent/utils';
import type { RoutineSummary } from 'domains/routine/types';
import { getTokenTotal } from 'domains/run/tokens';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { useRowLink } from '@web-app/hooks';
import { getRoutinePath } from '@web-app/paths';
import { ChangePromptMenuItem } from '../change-prompt-menu-item';
import { RunNowButton } from '../run-now-button';
import { AgentCell } from './agent-cell';
import { LastRunCell } from './last-run-cell';
import { RoutineTokens } from './routine-tokens';
import { ScheduleCell } from './schedule-cell';

function NoRoutinesState() {
  const { data } = useDaemonStatus();
  return (
    <EmptyState>
      No routines yet. Add a markdown file to{' '}
      <Text as="code" font="mono" className="wrap-anywhere">
        {data?.routinesDir ?? 'routines/'}
      </Text>{' '}
      to create one.
    </EmptyState>
  );
}

interface RoutinesTableProps {
  routines: RoutineSummary[];
  isShowingTokens: boolean;
}

export function RoutinesTable({ routines, isShowingTokens }: RoutinesTableProps) {
  const getRowClickHandler = useRowLink();
  if (routines.length === 0) return <NoRoutinesState />;
  const hasSeveralAccounts = listAccounts(routines).length > 1;
  const maxTokenTotal = Math.max(
    0,
    ...routines.map(({ tokenUsage }) => (tokenUsage ? getTokenTotal(tokenUsage.counts) : 0)),
  );
  return (
    <Table.Root>
      <Table.Header>
        <Table.Row>
          <Table.Head count={routines.length}>Routine</Table.Head>
          <Table.Head className="max-md:hidden">Description</Table.Head>
          <Table.Head>Schedule</Table.Head>
          <Table.Head>Next run</Table.Head>
          <Table.Head>Agent</Table.Head>
          <Table.Head>Last run</Table.Head>
          <Table.Head className="w-0">
            <Text className="sr-only">Actions</Text>
          </Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {routines.map(routine => (
          <Table.Row key={routine.name} onClick={getRowClickHandler(getRoutinePath(routine.name))}>
            <Table.Cell className="min-w-48 max-sm:min-w-56 max-sm:whitespace-normal">
              <HStack align="center" gap="2">
                <Text
                  asChild
                  variant="body"
                  weight="medium"
                  tone={routine.enabled ? 'fg' : 'secondary'}
                >
                  <Link to={getRoutinePath(routine.name)}>{routine.name}</Link>
                </Text>
                {!routine.enabled && (
                  <Badge size="small" variant="ghost">
                    Disabled
                  </Badge>
                )}
              </HStack>
              {routine.description && (
                <Text
                  as="div"
                  variant="body-sm"
                  tone="secondary"
                  className="line-clamp-2 md:hidden"
                >
                  {routine.description}
                </Text>
              )}
              {isShowingTokens && routine.tokenUsage && (
                <RoutineTokens usage={routine.tokenUsage} maxTotal={maxTokenTotal} />
              )}
            </Table.Cell>
            <Table.Cell
              tone="secondary"
              className="w-full min-w-32 whitespace-normal max-md:hidden"
            >
              <Box className="line-clamp-1" title={routine.description}>
                {routine.description}
              </Box>
            </Table.Cell>
            <Table.Cell className="min-w-36 whitespace-normal max-sm:min-w-44">
              <ScheduleCell routine={routine} />
            </Table.Cell>
            <Table.Cell tone="secondary" className="min-w-20 max-sm:min-w-22">
              <RelativeTime iso={routine.nextRunAt} />
            </Table.Cell>
            <Table.Cell className="min-w-48">
              <AgentCell routine={routine} hasSeveralAccounts={hasSeveralAccounts} />
            </Table.Cell>
            <Table.Cell className="min-w-52">
              <LastRunCell routine={routine} />
            </Table.Cell>
            <Table.Cell>
              <RunNowButton
                routine={routine.name}
                runs={routine.runs}
                isRunning={routine.running}
                variant="secondary"
                menu={<ChangePromptMenuItem routine={routine.name} />}
              />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}
