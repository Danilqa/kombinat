import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { LoadingState } from 'design-system';
import { Box } from 'design-system/primitives';
import { useCustomization } from '@web-app/customization';
import { LazyPageView, preloadLazyPages } from '@web-app/app-lazy-page';
import { LAZY_PAGES } from '@web-app/app-pages';
import { NotFoundPage } from '@web-app/pages/not-found';
import { RoutinesPage } from '@web-app/pages/routines';
import { HOME_PATH, INBOX_PATH, ROUTINES_PATH } from '@web-app/paths';

// As tall as the screen, so the footer stays below it until the page shows.
export function PageLoadingState() {
  return (
    <Box data-page-loading className="min-h-dvh">
      <LoadingState />
    </Box>
  );
}

interface RedirectProps {
  to: string;
}

// The next page waits for its data in a transition, which keeps this on screen meanwhile.
function Redirect({ to }: RedirectProps) {
  return (
    <>
      <Navigate to={to} replace />
      <PageLoadingState />
    </>
  );
}

export function AppRoutes() {
  const { home, routes = [] } = useCustomization();
  useEffect(() => preloadLazyPages(LAZY_PAGES), []);
  return (
    <Routes>
      <Route path={HOME_PATH} element={home ?? <Redirect to={ROUTINES_PATH} />} />
      <Route path={ROUTINES_PATH} element={<RoutinesPage />} />
      <Route path={INBOX_PATH} element={<Redirect to={ROUTINES_PATH} />} />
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
