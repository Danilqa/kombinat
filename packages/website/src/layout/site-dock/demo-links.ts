import { CalendarDays, ChartColumn, History, Waypoints, Workflow } from 'lucide-react';
import { CALENDAR_PATH, FLOWS_PATH, INSIGHTS_PATH, ROUTINES_PATH, RUNS_PATH } from 'web-app/paths';

interface DemoLink {
  label: string;
  href: string;
  icon: typeof Workflow;
}

export const DEMO_LINKS: DemoLink[] = [
  { label: 'Routines', href: ROUTINES_PATH, icon: Workflow },
  { label: 'Flows', href: FLOWS_PATH, icon: Waypoints },
  { label: 'Runs', href: RUNS_PATH, icon: History },
  { label: 'Calendar', href: CALENDAR_PATH, icon: CalendarDays },
  { label: 'Insights', href: INSIGHTS_PATH, icon: ChartColumn },
];
