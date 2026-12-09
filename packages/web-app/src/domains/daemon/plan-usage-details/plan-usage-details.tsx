import { Fragment } from 'react';

import { HelpTip, RelativeTime, cn } from 'design-system';
import { Box, Text, Grid } from 'design-system/primitives';
import { checkIsUsageLow, formatUsageLeft, getLeftRatio } from 'domains/agent/plan-usage';
import type { AccountLimits, DaemonStatus } from 'domains/daemon/types';
import { checkHasSeveralAccounts, getAccountLimits } from 'domains/daemon/utils';
import { formatCount } from 'utils/number-format';

interface AccountLimitListProps {
  account: AccountLimits;
}

function AccountLimitList({ account }: AccountLimitListProps) {
  return (
    <Grid as="dl" gapX="4" gapY="1" className="grid-cols-fit-fill">
      {account.limits.map(limit => {
        const isLow = checkIsUsageLow(limit);
        return (
          <Fragment key={limit.label}>
            <Text as="dt" tone="muted">
              {limit.label}
            </Text>
            <Text as="dd" isNumeric>
              <Text tone={isLow ? 'warning' : undefined}>{formatUsageLeft(limit)} left</Text>
              <Text tone="muted">
                {' '}
                · resets <RelativeTime iso={limit.resetsAt} hasTooltip={false} />
              </Text>
              <Box
                aria-hidden="true"
                as="span"
                radius="full"
                surface="overlay"
                className="mt-1 mb-1.5 block h-1"
              >
                <Box
                  as="span"
                  radius="full"
                  surface={isLow ? 'warning' : 'fg-secondary'}
                  className="block h-full"
                  style={{ width: `${getLeftRatio(limit) * 100}%` }}
                />
              </Box>
            </Text>
          </Fragment>
        );
      })}
      <Text as="dt" tone="muted">
        Updated
      </Text>
      <Text as="dd" isNumeric>
        <RelativeTime iso={account.updatedAt} hasTooltip={false} />
      </Text>
    </Grid>
  );
}

function AccountHint() {
  return (
    <HelpTip label="Run on another account" className="ml-1.5">
      To run a routine on another account, add{' '}
      <Text as="code" font="mono" className="whitespace-nowrap">
        account: &lt;name&gt;
      </Text>{' '}
      to it and run{' '}
      <Text as="code" font="mono" className="whitespace-nowrap">
        kombinat login &lt;name&gt;
      </Text>
      .
    </HelpTip>
  );
}

interface PlanUsageDetailsProps {
  status: DaemonStatus;
  className?: string;
}

export function PlanUsageDetails({ status, className }: PlanUsageDetailsProps) {
  const accounts = getAccountLimits(status);
  if (accounts.length === 0) return null;
  const hasSeveralAccounts = checkHasSeveralAccounts(status);
  return (
    <Box className={cn('space-y-3', className)}>
      {accounts.map((account, index) => (
        <Box key={account.label}>
          <Text as="p" weight="medium" className="mb-1.5">
            {hasSeveralAccounts ? (
              <>
                <Text className="break-all">{account.label}</Text>
                <Text weight="normal" tone="muted">
                  {' '}
                  · {formatCount(account.routines, 'routine')}
                </Text>
              </>
            ) : (
              'Claude plan'
            )}
            {index === 0 && <AccountHint />}
          </Text>
          <AccountLimitList account={account} />
        </Box>
      ))}
    </Box>
  );
}
