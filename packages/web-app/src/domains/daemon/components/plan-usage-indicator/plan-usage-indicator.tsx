import { Gauge } from 'lucide-react';

import { Icon, Popover, StatusPill } from 'design-system';
import { Text } from 'design-system/primitives';
import { checkIsUsageLow, formatUsageLeft, getMostUsedLimit } from 'domains/agent/plan-usage';
import type { CurrentUsageLimit } from 'domains/agent/types';
import { checkHasSeveralAccounts, getAccountLimits } from 'domains/daemon/utils';
import { PlanUsageDetails } from '../plan-usage-details';
import { useDaemonStatus } from '../../queries';

interface ShownAccount {
  label: string;
  limit: CurrentUsageLimit;
  isLow: boolean;
}

interface AccountLeftProps {
  account: ShownAccount;
  hasName: boolean;
}

function AccountLeft({ account, hasName }: AccountLeftProps) {
  return (
    <>
      {hasName ? (
        <Text className="inline-block max-w-24 truncate align-bottom lg:max-xl:max-w-14">
          {account.label}
        </Text>
      ) : (
        'Claude'
      )}{' '}
      <Text tone={account.isLow ? 'warning' : 'secondary'}>{formatUsageLeft(account.limit)}</Text>
    </>
  );
}

interface MoreAccountsProps {
  count: number;
}

function MoreAccounts({ count }: MoreAccountsProps) {
  if (count === 0) return null;
  return (
    <Text className="lg:max-xl:hidden">
      {' '}
      · +{count}
      <Text className="sr-only"> more {count === 1 ? 'account' : 'accounts'}</Text>
    </Text>
  );
}

// Reads the status that DaemonStatusIndicator polls. Below md it hides, and the plan shows in the
// popover of DaemonStatusIndicator instead.
export function PlanUsageIndicator() {
  const { data } = useDaemonStatus();
  const accounts = (data ? getAccountLimits(data) : []).flatMap(
    ({ label, limits }): ShownAccount[] => {
      const limit = getMostUsedLimit(limits);
      return limit === undefined ? [] : [{ label, limit, isLow: checkIsUsageLow(limit) }];
    },
  );
  // The least left first. The header has room for two, and while the nav shares its row, for one
  // without a count of the rest. The popover lists them all.
  const [first, second, ...rest] = accounts.toSorted(
    (a, b) => b.limit.usedRatio - a.limit.usedRatio,
  );
  if (data === undefined || first === undefined) return null;
  const hasSeveralAccounts = checkHasSeveralAccounts(data);
  const isEveryLow = accounts.every(({ isLow }) => isLow);
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <StatusPill
          tone={isEveryLow ? 'warning' : 'muted'}
          className="animate-in animation-duration-lg fade-in max-md:hidden"
        >
          <Icon icon={Gauge} size="sm" className="shrink-0" />
          <Text className="whitespace-nowrap">
            <AccountLeft account={first} hasName={hasSeveralAccounts} />
            {second && (
              <Text className="lg:max-xl:hidden">
                {' · '}
                <AccountLeft account={second} hasName />
              </Text>
            )}{' '}
            left
            <MoreAccounts count={rest.length} />
            <Text className="sr-only">, plan usage</Text>
          </Text>
        </StatusPill>
      </Popover.Trigger>
      {/* Several accounts can be taller than a phone, so the popover scrolls. It takes the focus
          itself: on its help tip, the tip's tooltip would take the first Escape. */}
      <Popover.Content
        side="bottom"
        align="end"
        isScrollable
        onOpenAutoFocus={event => {
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
        }}
      >
        <PlanUsageDetails status={data} />
      </Popover.Content>
    </Popover.Root>
  );
}
