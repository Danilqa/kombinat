import { PageHeader } from 'design-system';
import { Box } from 'design-system/primitives';
import { PlanForecast, WeekCalendar } from '@web-app/domains/calendar/components';
import { useStoredBoolean } from '@web-app/hooks';
import { DocumentTitle } from '@web-app/layout';

const FORECAST_OPEN_KEY = 'kombinat:calendar:plan-forecast-open';

export function CalendarPage() {
  const [isForecastOpen, setIsForecastOpen] = useStoredBoolean(FORECAST_OPEN_KEY, false);
  return (
    <Box>
      <DocumentTitle title="Calendar" />
      <PageHeader.Root
        title="Calendar"
        aside={<PlanForecast.Toggle isOpen={isForecastOpen} onOpenChange={setIsForecastOpen} />}
      />
      <PlanForecast.Panel isOpen={isForecastOpen} />
      <WeekCalendar />
    </Box>
  );
}
