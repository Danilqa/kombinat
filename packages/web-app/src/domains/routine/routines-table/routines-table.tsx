import { UserRound, Webhook } from 'lucide-react';
import { Link } from 'react-router';
import { Badge, EmptyState, RelativeTime, Table, Tooltip, cn } from 'design-system';
import { checkHasAccount, getAccountLabel, listAccounts } from 'domains/agent/utils';
import type { RoutineSummary } from 'domains/routine/types';
import { checkHasWebhookOrPoll } from 'domains/routine/utils';
import type { TokenUsage } from 'domains/run/types';
import { formatTokens, getTokenTotal } from 'domains/run/utils';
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
    <div className="text-fg">
      {routine.schedule ? (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <span>{routine.scheduleHuman}</span>
          </Tooltip.Trigger>
          <Tooltip.Content className="font-mono">{routine.schedule}</Tooltip.Content>
        </Tooltip.Root>
      ) : (
        routine.scheduleHuman
      )}
      {checkHasWebhookOrPoll(routine) && (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <span
              role="img"
              aria-label={webhookLabel}
              className="ml-1.5 inline-flex cursor-default align-[-2px] text-fg-muted"
            >
              <Webhook aria-hidden="true" className="size-3.5" />
            </span>
          </Tooltip.Trigger>
          <Tooltip.Content>{webhookLabel}</Tooltip.Content>
        </Tooltip.Root>
      )}
    </div>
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
      <div
        className="max-w-44 truncate font-mono text-body-sm text-fg"
        title={routine.model ?? routine.command ?? routine.agent}
      >
        {routine.model ?? routine.command ?? routine.agent}
      </div>
      <div className="text-body-sm text-fg-muted">
        {routine.agent}
        {routine.effort !== null && ` · effort ${routine.effort}`}
      </div>
      {/* One login needs no label, so the account shows once routines run on more than one. */}
      {hasSeveralAccounts && checkHasAccount(routine.agent) && (
        <Badge
          size="small"
          variant="ghost"
          className="mt-1 max-w-44"
          title={`Runs on the ${account} account`}
        >
          <UserRound aria-hidden="true" />
          <span className="sr-only">Account </span>
          <span className="truncate">{account}</span>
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
    <div className="space-y-1">
      <div className="flex items-start gap-1.5">
        {lastRun ? (
          <Link
            to={getRunPath(lastRun.routine, lastRun.id)}
            className="flex flex-col items-start gap-1"
          >
            <RunStatusBadge run={lastRun} />
            <span className="text-body-sm text-fg-muted tabular-nums">
              <RelativeTime iso={lastRun.startedAt} />
            </span>
          </Link>
        ) : (
          <span className="text-fg-muted">Never run</span>
        )}
        <WebhookQueueButton routine={routine.name} count={routine.queuedWebhooks} look="chip" />
      </div>
      {lastSkip && (
        <div className="text-body-sm text-fg-muted">
          Skipped <RelativeTime iso={lastSkip.at} /> ({getSkipReasonLabel(lastSkip.reason)})
        </div>
      )}
    </div>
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
    <div className="text-body-sm text-fg-muted tabular-nums">
      <span className={cn(isTop && 'text-warning')}>{formatTokens(total)}</span> tokens in 7 days
      {isTop && <span className="sr-only">, the most of all routines</span>}
    </div>
  );
}

function NoRoutinesState() {
  const { data } = useDaemonStatus();
  return (
    <EmptyState>
      No routines yet. Add a markdown file to{' '}
      <code className="font-mono">{data?.routinesDir ?? 'routines/'}</code> to create one.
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
            <span className="sr-only">Actions</span>
          </Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {routines.map(routine => (
          <Table.Row
            key={routine.name}
            className="cursor-pointer"
            onClick={getRowClickHandler(getRoutinePath(routine.name))}
          >
            <Table.Cell className="max-sm:min-w-44 max-sm:whitespace-normal">
              <div className="flex items-center gap-2">
                <Link
                  to={getRoutinePath(routine.name)}
                  className={cn(
                    'text-body font-medium underline-offset-4 hover:underline',
                    routine.enabled ? 'text-fg' : 'text-fg-secondary',
                  )}
                >
                  {routine.name}
                </Link>
                {!routine.enabled && (
                  <Badge size="small" variant="ghost">
                    Disabled
                  </Badge>
                )}
              </div>
              {routine.tokenUsage && (
                <RoutineTokens usage={routine.tokenUsage} maxTotal={maxTokenTotal} />
              )}
            </Table.Cell>
            <Table.Cell className="w-full min-w-48 whitespace-normal text-fg-secondary max-md:hidden">
              <div className="line-clamp-2" title={routine.description}>
                {routine.description}
              </div>
            </Table.Cell>
            <Table.Cell className="min-w-36 whitespace-normal max-sm:min-w-56">
              <ScheduleCell routine={routine} />
            </Table.Cell>
            <Table.Cell className="text-fg-secondary tabular-nums">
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
