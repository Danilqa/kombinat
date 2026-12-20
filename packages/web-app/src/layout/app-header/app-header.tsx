import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { BrandMark, useHeightProperty } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { useCustomization } from '@web-app/customization';
import { DaemonStatusIndicator, PlanUsageIndicator } from '@web-app/domains/daemon/components';
import { useDaemonStatus } from '@web-app/domains/daemon/queries';
import { InboxDrawer } from '@web-app/domains/inbox/components';
import { HOME_PATH } from '@web-app/paths';

const STATUS_WAIT_MS = 1000;

// The status sets the width of the pills, so the inbox waits for it instead of sliding over, but
// only for a moment: a daemon that does not answer must not hide them.
function useIsWaitingForStatus(): boolean {
  const { isPending } = useDaemonStatus();
  const [isWaitOver, setIsWaitOver] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setIsWaitOver(true), STATUS_WAIT_MS);
    return () => clearTimeout(timeout);
  }, []);
  return isPending && !isWaitOver;
}

export function AppHeader() {
  const headerRef = useHeightProperty('--app-header-height');
  const { announcement, homeHeaderActions } = useCustomization();
  const { pathname } = useLocation();
  const isHomeActions = pathname === HOME_PATH && homeHeaderActions !== undefined;
  const isWaitingForStatus = useIsWaitingForStatus();
  return (
    <>
      <Box aria-hidden="true" className="scroll-fade top-below-app-header max-sm:after:h-2" />
      <Box
        as="header"
        ref={headerRef}
        surface="page"
        className="sticky top-0 z-overlay mb-6 pt-safe max-sm:mb-2"
      >
        {announcement}
        <HStack
          align="center"
          gap="2"
          className="mx-auto max-w-page px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4"
        >
          <HStack
            asChild
            radius="md"
            variant="title-md"
            tone="fg"
            align="center"
            gap="2"
            className="mr-auto shrink-0"
          >
            <Link to={HOME_PATH}>
              <BrandMark />
              Kombinat
            </Link>
          </HStack>
          {isHomeActions ? (
            homeHeaderActions
          ) : (
            <HStack
              align="center"
              gap="2"
              className={
                isWaitingForStatus ? 'invisible' : 'animate-in animation-duration-lg fade-in'
              }
            >
              <InboxDrawer />
              <DaemonStatusIndicator />
              <PlanUsageIndicator />
            </HStack>
          )}
        </HStack>
      </Box>
    </>
  );
}
