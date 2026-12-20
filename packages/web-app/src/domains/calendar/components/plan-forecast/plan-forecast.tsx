import { Fragment } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, Card, ErrorState, Icon, cn } from 'design-system';
import { Box, Text } from 'design-system/primitives';
import { getAccountLabel } from 'domains/agent/utils';
import { checkHasWeeklyLimit } from 'domains/daemon/utils';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { QueryBoundary } from '@web-app/query-boundary';
import { usePlanForecasts, usePrefetchPlanForecasts } from '../../queries';
import { AccountForecast } from './account-forecast';

const PANEL_ID = 'plan-forecast';

interface PlanForecastToggleProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

// Only once a Claude account reported its weekly limit, so other setups never see the forecast.
function useHasWeeklyLimit(): boolean {
  const { data: status } = useDaemonStatus();
  return status !== undefined && checkHasWeeklyLimit(status);
}

function PlanForecastToggle({ isOpen, onOpenChange }: PlanForecastToggleProps) {
  const hasWeeklyLimit = useHasWeeklyLimit();
  if (!hasWeeklyLimit) return null;
  return <PrefetchedToggle isOpen={isOpen} onOpenChange={onOpenChange} />;
}

interface PrefetchedToggleProps extends PlanForecastToggleProps {}

function PrefetchedToggle({ isOpen, onOpenChange }: PrefetchedToggleProps) {
  usePrefetchPlanForecasts();
  return (
    <Button
      variant="tertiary"
      size="small"
      aria-expanded={isOpen}
      aria-controls={PANEL_ID}
      className="animate-in duration-lg fade-in"
      onClick={() => onOpenChange(!isOpen)}
    >
      Plan forecast
      <Icon
        size="sm"
        icon={ChevronDown}
        className={cn('transition-transform duration-md ease-out-quint', isOpen && 'rotate-180')}
      />
    </Button>
  );
}

interface ForecastListProps {
  isPolling: boolean;
}

function ForecastList({ isPolling }: ForecastListProps) {
  const { data: forecasts, error } = usePlanForecasts({ isPolling });
  if (error) return <ErrorState message={error.message} />;
  if (forecasts.length === 0) {
    return (
      <Text as="p" variant="body-sm" tone="muted" className="p-4 sm:px-6">
        No weekly limit to forecast yet. It shows once a Claude routine runs.
      </Text>
    );
  }
  const hasSeveralAccounts = forecasts.length > 1;
  return forecasts.map((forecast, index) => (
    <Fragment key={getAccountLabel(forecast.account)}>
      {index > 0 && <Box as="hr" border="default" />}
      <AccountForecast
        forecast={forecast}
        label={hasSeveralAccounts ? getAccountLabel(forecast.account) : null}
      />
    </Fragment>
  ));
}

interface PlanForecastPanelProps {
  isOpen: boolean;
}

// It opens without a fold: a fold moves the week below on every frame, which repaints all its blocks.
function PlanForecastPanel({ isOpen }: PlanForecastPanelProps) {
  const hasWeeklyLimit = useHasWeeklyLimit();
  if (!isOpen || !hasWeeklyLimit) return null;
  return (
    <Box
      id={PANEL_ID}
      aria-label="Plan forecast"
      as="section"
      className="mb-4 animate-in duration-md fade-in"
    >
      <Card.Root>
        <QueryBoundary>
          <ForecastList isPolling={isOpen} />
        </QueryBoundary>
      </Card.Root>
    </Box>
  );
}

export { PlanForecastToggle as Toggle, PlanForecastPanel as Panel };
