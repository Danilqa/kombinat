import { lazy, useEffect, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useCustomization } from '@web-app/customization';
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

const lazyPageLoaders: (() => Promise<unknown>)[] = [];

function toLazyPage<Name extends string>(
  load: () => Promise<Record<Name, ComponentType>>,
  name: Name,
) {
  lazyPageLoaders.push(load);
  return lazy<ComponentType>(async () => ({ default: (await load())[name] }));
}

function preloadLazyPages() {
  for (const load of lazyPageLoaders) void load().catch(() => undefined);
}

const CalendarPage = toLazyPage(() => import('@web-app/pages/calendar'), 'CalendarPage');
const ChangePromptPage = toLazyPage(
  () => import('@web-app/pages/change-prompt'),
  'ChangePromptPage',
);
const FlowPage = toLazyPage(() => import('@web-app/pages/flow'), 'FlowPage');
const FlowRunPage = toLazyPage(() => import('@web-app/pages/flow-run'), 'FlowRunPage');
const FlowsPage = toLazyPage(() => import('@web-app/pages/flows'), 'FlowsPage');
const InsightsPage = toLazyPage(() => import('@web-app/pages/insights'), 'InsightsPage');
const NewRunPage = toLazyPage(() => import('@web-app/pages/new-run'), 'NewRunPage');
const RoutinePage = toLazyPage(() => import('@web-app/pages/routine'), 'RoutinePage');
const RunPage = toLazyPage(() => import('@web-app/pages/run'), 'RunPage');
const RunsPage = toLazyPage(() => import('@web-app/pages/runs'), 'RunsPage');
const TemplatePage = toLazyPage(() => import('@web-app/pages/template'), 'TemplatePage');
const TemplatesPage = toLazyPage(() => import('@web-app/pages/templates'), 'TemplatesPage');

export function AppRoutes() {
  const { routes = [] } = useCustomization();
  useEffect(preloadLazyPages, []);
  return (
    <Routes>
      <Route path={ROUTINES_PATH} element={<RoutinesPage />} />
      <Route path={FLOWS_PATH} element={<FlowsPage />} />
      <Route path={FLOW_PATH} element={<FlowPage />} />
      <Route path={FLOW_RUN_PATH} element={<FlowRunPage />} />
      <Route path={CALENDAR_PATH} element={<CalendarPage />} />
      <Route path={RUNS_PATH} element={<RunsPage />} />
      <Route path={NEW_RUN_PATH} element={<NewRunPage />} />
      <Route path={INBOX_PATH} element={<Navigate to={ROUTINES_PATH} replace />} />
      <Route path={INSIGHTS_PATH} element={<InsightsPage />} />
      <Route path={ROUTINE_PATH} element={<RoutinePage />} />
      <Route path={CHANGE_PROMPT_PATH} element={<ChangePromptPage />} />
      <Route path={TEMPLATES_PATH} element={<TemplatesPage />} />
      <Route path={TEMPLATE_PATH} element={<TemplatePage />} />
      <Route path={RUN_PATH} element={<RunPage />} />
      {routes.map(({ path, element }) => (
        <Route key={path} path={path} element={element} />
      ))}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
