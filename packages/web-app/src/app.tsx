import { Suspense } from 'react';
import { useLocation } from 'react-router';
import { Box, VStack } from 'design-system/primitives';
import { AppProviders } from '@web-app/app-providers';
import { AppRoutes, PageLoadingState } from '@web-app/app-routes';
import { useCustomization, type Customization } from '@web-app/customization';
import { useLiveUpdates } from '@web-app/domains/daemon/queries';
import { useInbox } from '@web-app/domains/inbox/queries';
import { useRunNotifications } from '@web-app/domains/inbox/hooks';
import { UpdateCard } from '@web-app/domains/release/components';
import { useAppBadge, useFocusMainOnNavigate, useKeepScrollOnReload } from '@web-app/hooks';
import { AppDock, AppFooter, AppHeader } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';

const MAIN_ID = 'main';

function AppLayout() {
  const { footer, pages } = useCustomization();
  useFocusMainOnNavigate(MAIN_ID);
  useKeepScrollOnReload(MAIN_ID);
  useLiveUpdates();
  useAppBadge(useInbox({ isPolling: true }).data?.runs.length);
  useRunNotifications();
  const { pathname } = useLocation();
  return (
    <VStack className="group/app min-h-dvh pr-safe-drawer pb-dock pl-safe">
      <Box className="flex-1 pb-20">
        <a href={`#${MAIN_ID}`} className="skip-link">
          Skip to content
        </a>
        <AppHeader />
        <AppDock />
        {pathname === ROUTINES_PATH && pages?.routines?.banner}
        <Box
          id={MAIN_ID}
          tabIndex={-1}
          as="main"
          focusRing="hidden"
          className="mx-auto max-w-page px-4 data-page-loading:invisible sm:px-6"
        >
          <Suspense fallback={<PageLoadingState />}>
            <Box key={pathname} className="animate-in duration-sm ease-out-quint fade-in">
              <AppRoutes />
            </Box>
          </Suspense>
        </Box>
      </Box>
      {/* Above the footer, so a short page keeps its footer at the bottom as the card comes and goes. */}
      <UpdateCard />
      {/* Shows with the page, so it does not rise into view from under the loading state. */}
      <Box className="group-has-data-page-loading/app:invisible">
        {footer === undefined ? <AppFooter /> : footer}
      </Box>
    </VStack>
  );
}

interface AppProps {
  customization?: Customization;
}

export function App({ customization = {} }: AppProps) {
  return (
    <AppProviders customization={customization}>
      <AppLayout />
    </AppProviders>
  );
}

export { loadWithFonts } from '@web-app/app-fonts';
export { loadInitialPage } from '@web-app/app-pages';
