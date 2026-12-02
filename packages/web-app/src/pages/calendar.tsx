import { PageHeader } from 'design-system';
import { WeekCalendar } from '@web-app/domains/calendar/components';
import { DocumentTitle } from '@web-app/layout';

export function CalendarPage() {
  return (
    <div>
      <DocumentTitle title="Calendar" />
      <PageHeader.Root title="Calendar" />
      <WeekCalendar />
    </div>
  );
}
