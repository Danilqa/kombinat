import { UserRound, Webhook } from 'lucide-react';
import { Link } from 'react-router';
import { Badge, EmptyState, Icon, RelativeTime, Table, Tooltip } from 'design-system';
import { Text, Box, HStack } from 'design-system/primitives';
import { checkHasAccount, getAccountLabel, listAccounts } from 'domains/agent/utils';
import type { RoutineSummary } from 'domains/routine/types';
import { checkHasWebhookOrPoll } from 'domains/routine/utils';
import { formatTokens, getTokenTotal } from 'domains/run/tokens';
import type { TokenUsage } from 'domains/run/types';
import { getSkipReasonLabel } from 'domains/scheduler/utils';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { RunStatusBadge } from '@web-app/domains/run/components';
import { useRowLink } from '@web-app/hooks';
import { getRoutinePath, getRunPath } from '@web-app/paths';
import { ChangePromptMenuItem } from '../change-prompt-menu-item';
import { RunNowButton } from '../run-now-button';
import { WebhookQueueButton } from '../webhook-queue-button';

interface ScheduleCellProps {
  routine: RoutineSummary;
}

function getWebhookLabel(routine: RoutineSummary): string {
  if (routine.webhook) return routine.schedule ? 'Also runs on webhook' : 'Runs on webhook';
  return routine.schedule ? 'Also polls for new items' : 'Polls for new items';
}

function ScheduleCell({ routine }: ScheduleCellProps) {
  const webhookLabel = getWebhookLabel(routine);
  return (
    <Text as="div" tone="fg">
      {routine.schedule ? (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Text>{routine.scheduleHuman}</Text>
          </Tooltip.Trigger>
          <Tooltip.Content isMono>{routine.schedule}</Tooltip.Content>
        </Tooltip.Root>
      ) : (
        routine.scheduleHuman
      )}
      {checkHasWebhookOrPoll(routine) && (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Text
              role="img"
              aria-label={webhookLabel}
              tone="muted"
              className="ml-1.5 inline-flex cursor-default align-icon"
            >
              <Icon icon={Webhook} size="sm" />
            </Text>
          </Tooltip.Trigger>
          <Tooltip.Content>{webhookLabel}</Tooltip.Content>
        </Tooltip.Root>
      )}
    </Text>
  );
}

interface AgentCellProps {
  routine: RoutineSummary;
  hasSeveralAccounts: boolean;
}

function AgentCell({ routine, hasSeveralAccounts }: AgentCellProps) {
  const account = getAccountLabel(routine.account);
  return (
    <>
      <Text
        as="div"
        font="mono"
        variant="body-sm"
        tone="fg"
        className="max-w-44 truncate"
        title={routine.model ?? routine.command ?? routine.agent}
      >
        {routine.model ?? routine.command ?? routine.agent}
      </Text>
      <Text as="div" variant="body-sm" tone="muted">
        {routine.agent}
        {routine.effort !== null && ` · effort ${routine.effort}`}
      </Text>
      {/* One login needs no label, so the account shows once routines run on more than one. */}
      {hasSeveralAccounts && checkHasAccount(routine.agent) && (
        <Badge
          size="small"
          variant="ghost"
          className="mt-1 max-w-44"
          title={`Runs on the ${account} account`}
        >
          <UserRound aria-hidden="true" />
          <Text className="sr-only">Account </Text>
          <Text className="truncate">{account}</Text>
        </Badge>
      )}
    </>
  );
}

interface LastRunCellProps {
  routine: RoutineSummary;
}

function LastRunCell({ routine }: LastRunCellProps) {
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
        <WebhookQueueButton routine={routine.name} count={routine.queuedWebhooks} look="chip" />
      </HStack>
      {lastSkip && (
        <Text as="div" variant="body-sm" tone="muted">
          Skipped <RelativeTime iso={lastSkip.at} /> ({getSkipReasonLabel(lastSkip.reason)})
        </Text>
      )}
    </Box>
  );
}

interface RoutineTokensProps {
  usage: TokenUsage;
  maxTotal: number;
}

// A line under the name, since the table has no room for another column beside Run now.
function RoutineTokens({ usage, maxTotal }: RoutineTokensProps) {
  const total = getTokenTotal(usage.counts);
  const isTop = total > 0 && total === maxTotal;
  return (
    <Text as="div" variant="body-sm" tone="muted" isNumeric>
      <Text tone={isTop ? 'warning' : undefined}>{formatTokens(total)}</Text> tokens in 7 days
      {isTop && <Text className="sr-only">, the most of all routines</Text>}
    </Text>
  );
}

function NoRoutinesState() {
  const { data } = useDaemonStatus();
  return (
    <EmptyState>
      No routines yet. Add a markdown file to{' '}
      <Text as="code" font="mono">
        {data?.routinesDir ?? 'routines/'}
      </Text>{' '}
      to create one.
    </EmptyState>
  );
}

interface RoutinesTableProps {
  routines: RoutineSummary[];
}

export function RoutinesTable({ routines }: RoutinesTableProps) {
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
          <Table.Head>Routine</Table.Head>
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
            <Table.Cell className="max-sm:min-w-44 max-sm:whitespace-normal">
              <HStack align="center" gap="2">
                <Text
                  asChild
                  variant="body"
                  weight="medium"
                  hasHoverUnderline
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
              {routine.tokenUsage && (
                <RoutineTokens usage={routine.tokenUsage} maxTotal={maxTokenTotal} />
              )}
            </Table.Cell>
            <Table.Cell
              tone="secondary"
              className="w-full min-w-48 whitespace-normal max-md:hidden"
            >
              <Box className="line-clamp-2" title={routine.description}>
                {routine.description}
              </Box>
            </Table.Cell>
            <Table.Cell className="min-w-36 whitespace-normal max-sm:min-w-56">
              <ScheduleCell routine={routine} />
            </Table.Cell>
            <Table.Cell tone="secondary">
              <RelativeTime iso={routine.nextRunAt} />
            </Table.Cell>
            <Table.Cell>
              <AgentCell routine={routine} hasSeveralAccounts={hasSeveralAccounts} />
            </Table.Cell>
            <Table.Cell>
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
