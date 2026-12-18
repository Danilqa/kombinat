import { Link, useLocation } from 'react-router';
import { BrandMark, useHeightProperty } from 'design-system';
import { Box, HStack } from 'design-system/primitives';
import { useCustomization } from '@web-app/customization';
import { DaemonStatusIndicator, PlanUsageIndicator } from '@web-app/domains/daemon/components';
import { InboxDrawer } from '@web-app/domains/inbox/components';
import { HOME_PATH } from '@web-app/paths';

export function AppHeader() {
  const headerRef = useHeightProperty('--app-header-height');
  const { announcement, homeHeaderActions } = useCustomization();
  const { pathname } = useLocation();
  const isHomeActions = pathname === HOME_PATH && homeHeaderActions !== undefined;
  return (
    <>
      <Box aria-hidden="true" className="scroll-fade top-below-app-header max-sm:after:h-2" />
      <Box
        as="header"
        ref={headerRef}
        surface="frosted"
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
            <>
              <InboxDrawer />
              <DaemonStatusIndicator />
              <PlanUsageIndicator />
            </>
          )}
        </HStack>
      </Box>
    </>
  );
}
