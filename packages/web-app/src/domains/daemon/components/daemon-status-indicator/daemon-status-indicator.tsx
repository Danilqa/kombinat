import type { ReactNode } from 'react';
import { P, match } from 'ts-pattern';

import {
  ButtonLabels,
  PingingStatusDot,
  Popover,
  RelativeTime,
  type StatusDotTone,
  StatusPill,
} from 'design-system';
import { Text, Grid } from 'design-system/primitives';
import type { DaemonHealth, DaemonStatus } from 'domains/daemon/types';
import {
  checkIsDiskLow,
  checkIsOverRunLimit,
  formatCpuLoad,
  formatDiskSpace,
  getDaemonHealth,
} from 'domains/daemon/utils';
import { PlanUsageDetails } from '../plan-usage-details';
import { useDaemonStatus } from '../../queries';

interface DaemonHealthAppearance {
  label: string;
  hint: ReactNode;
  tone: StatusDotTone;
}

const daemonHealthAppearances: Record<DaemonHealth, DaemonHealthAppearance> = {
  healthy: { label: 'Scheduler is ticking', hint: null, tone: 'positive' },
  stale: { label: 'Scheduler has not ticked recently', hint: null, tone: 'warning' },
  unreachable: {
    label: 'Daemon is unreachable',
    hint: (
      <>
        Check it with{' '}
        <Text as="code" font="mono">
          kombinat status
        </Text>{' '}
        in your routines folder.
      </>
    ),
    tone: 'negative',
  },
};

function checkHasRunning(status: DaemonStatus | undefined): boolean {
  return status !== undefined && status.running > 0;
}

interface DaemonStatusSummaryProps {
  health: DaemonHealth;
  status: DaemonStatus | undefined;
}

// Every unhealthy state gets its own visible text, so the dot colour is not the only cue.
function DaemonStatusSummary({ health, status }: DaemonStatusSummaryProps) {
  return (
    match({ health, status })
      .with({ health: 'stale' }, () => <Text tone="warning">Scheduler stalled</Text>)
      // Both forms keep one width, so the header's controls stay still when a run starts or ends.
      .with({ health: 'healthy', status: P.nonNullable }, ({ status: healthy }) => (
        <ButtonLabels
          labels={[
            <>
              <Text tone="secondary" isNumeric>
                {healthy.running}
              </Text>{' '}
              of{' '}
              <Text tone="secondary" isNumeric>
                {healthy.maxConcurrentRuns}
              </Text>{' '}
              running
            </>,
            <>
              <Text tone="secondary" isNumeric>
                {healthy.running}
              </Text>{' '}
              running
            </>,
          ]}
          shown={checkIsOverRunLimit(healthy) ? 1 : 0}
        />
      ))
      .otherwise(() => <Text>Offline</Text>)
  );
}

interface DaemonStatusDetailsProps {
  status: DaemonStatus;
}

function DaemonStatusDetails({ status }: DaemonStatusDetailsProps) {
  return (
    <Grid as="dl" gapX="4" gapY="1" className="grid-cols-fit-fill">
      <Text as="dt" tone="muted">
        Running
      </Text>
      <Text as="dd" isNumeric>
        {status.running}
        {checkIsOverRunLimit(status) ? ', over the limit of ' : ' of '}
        {status.maxConcurrentRuns}
      </Text>
      <Text as="dt" tone="muted">
        Daemon PID
      </Text>
      <Text as="dd" font="mono" isNumeric>
        {status.pid}
      </Text>
      <Text as="dt" tone="muted">
        Last tick
      </Text>
      <Text as="dd" isNumeric>
        {status.lastTickAt === null ? (
          'never'
        ) : (
          <RelativeTime iso={status.lastTickAt} hasTooltip={false} />
        )}
      </Text>
      <Text as="dt" tone="muted">
        Time zone
      </Text>
      <Text as="dd" font="mono">
        {status.timezone}
      </Text>
      {status.disk && (
        <>
          <Text as="dt" tone="muted">
            Disk
          </Text>
          <Text as="dd" isNumeric tone={checkIsDiskLow(status.disk) ? 'warning' : undefined}>
            {formatDiskSpace(status.disk)}
          </Text>
        </>
      )}
      {status.cpuLoad !== undefined && (
        <>
          <Text as="dt" tone="muted">
            CPU load
          </Text>
          <Text as="dd" isNumeric>
            {formatCpuLoad(status.cpuLoad)}
          </Text>
        </>
      )}
    </Grid>
  );
}

export function DaemonStatusIndicator() {
  const { data, isError, isFetched, isPending } = useDaemonStatus({ isPolling: true });
  // A query without data is pending again while it refetches, and the daemon is still unreachable then.
  if (isPending && !isFetched) {
    // Holds the width of the loaded summary so the navigation next to it does not jump.
    return (
      <StatusPill asChild className="invisible gap-2">
        <Text aria-hidden="true">
          <Text className="size-1.5" />0 of 0 running
        </Text>
      </StatusPill>
    );
  }
  const health = getDaemonHealth(data, isError);
  const appearance = daemonHealthAppearances[health];
  return (
    <>
      <Text role="status" className="sr-only">
        {appearance.label}
      </Text>
      <Popover.Root>
        <Popover.Trigger asChild>
          <StatusPill className="animate-in gap-2 animation-duration-lg fade-in">
            <PingingStatusDot
              aria-hidden="true"
              tone={appearance.tone}
              isPinging={checkHasRunning(data)}
            />
            <DaemonStatusSummary health={health} status={data} />
            <Text className="sr-only">, daemon status</Text>
          </StatusPill>
        </Popover.Trigger>
        {/* Several accounts can be taller than a phone, so the popover scrolls. */}
        <Popover.Content side="bottom" align="end" isScrollable>
          <Text as="p" weight="medium" className="mb-1.5">
            {appearance.label}
          </Text>
          {appearance.hint && (
            <Text as="p" tone="muted">
              {appearance.hint}
            </Text>
          )}
          {data && <DaemonStatusDetails status={data} />}
          {data && <PlanUsageDetails status={data} className="mt-3 md:hidden" />}
        </Popover.Content>
      </Popover.Root>
    </>
  );
}
