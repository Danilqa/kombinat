import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useCustomization } from '@web-app/customization';
import { LazyPageView, preloadLazyPages } from '@web-app/app-lazy-page';
import { LAZY_PAGES } from '@web-app/app-pages';
import { NotFoundPage } from '@web-app/pages/not-found';
import { RoutinesPage } from '@web-app/pages/routines';
import { INBOX_PATH, ROUTINES_PATH } from '@web-app/paths';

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
