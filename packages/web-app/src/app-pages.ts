import { loadLazyPageAt, toLazyPage } from '@web-app/app-lazy-page';
import {
  CALENDAR_PATH,
  CHANGE_PROMPT_PATH,
  FLOWS_PATH,
  FLOW_PATH,
  FLOW_RUN_PATH,
  INSIGHTS_PATH,
  NEW_RUN_PATH,
  ROUTINE_PATH,
  RUNS_PATH,
  RUN_PATH,
  TEMPLATES_PATH,
  TEMPLATE_PATH,
} from '@web-app/paths';

export const LAZY_PAGES = [
  toLazyPage(FLOWS_PATH, () => import('@web-app/pages/flows'), 'FlowsPage'),
  toLazyPage(FLOW_PATH, () => import('@web-app/pages/flow'), 'FlowPage'),
  toLazyPage(FLOW_RUN_PATH, () => import('@web-app/pages/flow-run'), 'FlowRunPage'),
  toLazyPage(CALENDAR_PATH, () => import('@web-app/pages/calendar'), 'CalendarPage'),
  toLazyPage(RUNS_PATH, () => import('@web-app/pages/runs'), 'RunsPage'),
  toLazyPage(NEW_RUN_PATH, () => import('@web-app/pages/new-run'), 'NewRunPage'),
  toLazyPage(INSIGHTS_PATH, () => import('@web-app/pages/insights'), 'InsightsPage'),
  toLazyPage(ROUTINE_PATH, () => import('@web-app/pages/routine'), 'RoutinePage'),
  toLazyPage(CHANGE_PROMPT_PATH, () => import('@web-app/pages/change-prompt'), 'ChangePromptPage'),
  toLazyPage(TEMPLATES_PATH, () => import('@web-app/pages/templates'), 'TemplatesPage'),
  toLazyPage(TEMPLATE_PATH, () => import('@web-app/pages/template'), 'TemplatePage'),
  toLazyPage(RUN_PATH, () => import('@web-app/pages/run'), 'RunPage'),
];

export function loadInitialPage(): Promise<void> {
  const pathname = location.pathname.slice(import.meta.env.BASE_URL.length - 1);
  return loadLazyPageAt(LAZY_PAGES, pathname);
}
