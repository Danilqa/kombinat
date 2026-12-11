import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useCustomization } from '@web-app/customization';
import { LazyPageView, loadLazyPageAt, preloadLazyPages, toLazyPage } from '@web-app/app-lazy-page';
import { NotFoundPage } from '@web-app/pages/not-found';
import { RoutinesPage } from '@web-app/pages/routines';
import {
  CALENDAR_PATH,
  CHANGE_PROMPT_PATH,
  FLOWS_PATH,
  FLOW_PATH,
  FLOW_RUN_PATH,
  INBOX_PATH,
  INSIGHTS_PATH,
  NEW_RUN_PATH,
  ROUTINES_PATH,
  ROUTINE_PATH,
  RUNS_PATH,
  RUN_PATH,
  TEMPLATES_PATH,
  TEMPLATE_PATH,
} from '@web-app/paths';

const LAZY_PAGES = [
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

export function AppRoutes() {
  const { routes = [] } = useCustomization();
  useEffect(() => preloadLazyPages(LAZY_PAGES), []);
  return (
    <Routes>
      <Route path={ROUTINES_PATH} element={<RoutinesPage />} />
      <Route path={INBOX_PATH} element={<Navigate to={ROUTINES_PATH} replace />} />
      {LAZY_PAGES.map(page => (
        <Route key={page.path} path={page.path} element={<LazyPageView page={page} />} />
      ))}
      {routes.map(({ path, element }) => (
        <Route key={path} path={path} element={element} />
      ))}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
