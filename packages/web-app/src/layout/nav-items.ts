import { CalendarDays, ChartColumn, History, Inbox, Waypoints, Workflow } from 'lucide-react';

import {
  CALENDAR_PATH,
  FLOWS_PATH,
  INBOX_PATH,
  INSIGHTS_PATH,
  ROUTINES_PATH,
  RUNS_PATH,
  TEMPLATES_PATH,
} from '@web-app/paths';

export interface NavItem {
  label: string;
  to: string;
  icon: typeof Workflow;
  checkIsActive: (pathname: string) => boolean;
}

export const navItems: NavItem[] = [
  {
    label: 'Routines',
    to: ROUTINES_PATH,
    icon: Workflow,
    checkIsActive: pathname =>
      pathname === ROUTINES_PATH ||
      pathname.startsWith('/routines/') ||
      pathname.startsWith(TEMPLATES_PATH),
  },
  {
    label: 'Flows',
    to: FLOWS_PATH,
    icon: Waypoints,
    checkIsActive: pathname => pathname.startsWith(FLOWS_PATH),
  },
  {
    label: 'Calendar',
    to: CALENDAR_PATH,
    icon: CalendarDays,
    checkIsActive: pathname => pathname.startsWith(CALENDAR_PATH),
  },
  {
    label: 'Runs',
    to: RUNS_PATH,
    icon: History,
    checkIsActive: pathname => pathname.startsWith(RUNS_PATH),
  },
  {
    label: 'Insights',
    to: INSIGHTS_PATH,
    icon: ChartColumn,
    checkIsActive: pathname => pathname.startsWith(INSIGHTS_PATH),
  },
  {
    label: 'Inbox',
    to: INBOX_PATH,
    icon: Inbox,
    checkIsActive: pathname => pathname.startsWith(INBOX_PATH),
  },
];
