import { useStoredBoolean } from 'design-system';
import { Box } from 'design-system/primitives';
import { PlanForecast, WeekCalendar } from '@web-app/domains/calendar/components';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';

const FORECAST_OPEN_KEY = 'kombinat:calendar:plan-forecast-open';

export function CalendarPage() {
  const [isForecastOpen, setIsForecastOpen] = useStoredBoolean(FORECAST_OPEN_KEY, false);
  return (
    <Box>
      <DocumentTitle title="Calendar" />
      <Breadcrumbs
        crumbs={[{ label: 'Routines', to: ROUTINES_PATH }]}
        title="Calendar"
        aside={<PlanForecast.Toggle isOpen={isForecastOpen} onOpenChange={setIsForecastOpen} />}
      />
      <PlanForecast.Panel isOpen={isForecastOpen} />
      <WeekCalendar />
    </Box>
  );
}
