import { Fragment } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, Card, ErrorState, LoadingState, cn } from 'design-system';
import { getAccountLabel } from 'domains/agent/utils';
import { checkHasWeeklyLimit } from 'domains/daemon/utils';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { usePlanForecasts } from '../queries';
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
  return (
    <Button
      variant="tertiary"
      size="small"
      aria-expanded={isOpen}
      aria-controls={PANEL_ID}
      className="animate-in duration-300 fade-in"
      onClick={() => onOpenChange(!isOpen)}
    >
      Plan forecast
      <ChevronDown
        aria-hidden="true"
        className={cn('transition-transform duration-200 ease-out-quint', isOpen && 'rotate-180')}
      />
    </Button>
  );
}

interface ForecastListProps {
  isPolling: boolean;
}

function ForecastList({ isPolling }: ForecastListProps) {
  const { data: forecasts, error, isPending } = usePlanForecasts(isPolling);
  if (isPending) return <LoadingState />;
  if (error) return <ErrorState message={error.message} />;
  if (forecasts.length === 0) {
    return (
      <p className="p-4 text-body-sm text-fg-muted">
        No weekly limit to forecast yet. It shows once a Claude routine runs.
      </p>
    );
  }
  const hasSeveralAccounts = forecasts.length > 1;
  return forecasts.map((forecast, index) => (
    <Fragment key={getAccountLabel(forecast.account)}>
      {index > 0 && <hr className="border-line" />}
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
    <section
      id={PANEL_ID}
      aria-label="Plan forecast"
      className="mb-4 animate-in duration-200 fade-in"
    >
      <Card.Root>
        <ForecastList isPolling={isOpen} />
      </Card.Root>
    </section>
  );
}

export { PlanForecastToggle as Toggle, PlanForecastPanel as Panel };
