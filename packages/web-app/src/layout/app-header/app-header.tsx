import { Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  BrandMark,
  Button,
  Icon,
  Kbd,
  NavPill,
  SlidingPill,
  cn,
  useHeightProperty,
} from 'design-system';
import { Box, HStack, Text } from 'design-system/primitives';
import { DaemonStatusIndicator, PlanUsageIndicator } from '@web-app/domains/daemon/components';
import { InboxIconLink, UnreadBadge } from '@web-app/domains/inbox/components';
import { useInbox } from '@web-app/domains/inbox/queries';
import { INBOX_PATH, INSIGHTS_PATH, ROUTINES_PATH } from '@web-app/paths';
import { navItems, type NavItem } from '../nav-items';
import {
  SEARCH_SHORTCUT_ARIA,
  SEARCH_SHORTCUT_LABEL,
  useSearchShortcut,
  SearchDialog,
} from '../search-dialog';

type NavCurrent = 'page' | 'true';

// On a detail page the section link is "current" but not the current page: the breadcrumb is.
function getNavCurrent(item: NavItem, pathname: string): NavCurrent | undefined {
  if (pathname === item.to) return 'page';
  return item.checkIsActive(pathname) ? 'true' : undefined;
}

interface NavLinkItemProps {
  item: NavItem;
  pathname: string;
  unreadCount: number;
}

function NavLinkItem({ item, pathname, unreadCount }: NavLinkItemProps) {
  const isActive = item.checkIsActive(pathname);
  return (
    <NavPill isActive={isActive}>
      <Link
        to={item.to}
        aria-current={getNavCurrent(item, pathname)}
        data-active={isActive || undefined}
      >
        <Icon icon={item.icon} size="sm" className="shrink-0" />
        <Text className={cn(item.to === INSIGHTS_PATH && 'max-sm:sr-only')}>{item.label}</Text>
        {unreadCount > 0 && <UnreadBadge count={unreadCount} className="ml-0.5" />}
      </Link>
    </NavPill>
  );
}

export function AppHeader() {
  const { pathname } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const unreadCount = useInbox({ isPolling: true }).data?.runs.length ?? 0;
  useHeightProperty(headerRef, '--app-header-height');
  useSearchShortcut(() => setIsSearchOpen(isOpen => !isOpen));
  // Below lg the nav takes a row of its own. Five tabs don't fit it on phones, so there the Inbox
  // moves up beside the search and Insights keeps only its icon.
  return (
    <>
      <Box aria-hidden="true" className="scroll-fade top-below-app-header" />
      <Box
        as="header"
        ref={headerRef}
        surface="frosted"
        className="sticky top-0 z-overlay mb-6 pt-safe"
      >
        <HStack
          isWrapping
          align="center"
          gap="2"
          className="mx-auto max-w-page px-4 pt-4 pb-3 sm:gap-y-3 sm:px-6 sm:pt-6 sm:pb-4"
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
            <Link to={ROUTINES_PATH}>
              <BrandMark />
              Kombinat
            </Link>
          </HStack>
          <Box aria-label="Main" as="nav" className="relative max-lg:order-last max-lg:w-full">
            <SlidingPill activeSelector="[data-active]" />
            <HStack as="ul" align="center" gap="1">
              {navItems.map(item => (
                <Box
                  key={item.to}
                  as="li"
                  className={cn(item.to === INBOX_PATH && 'max-sm:hidden')}
                >
                  <NavLinkItem
                    item={item}
                    pathname={pathname}
                    unreadCount={item.to === INBOX_PATH ? unreadCount : 0}
                  />
                </Box>
              ))}
            </HStack>
          </Box>
          <InboxIconLink pathname={pathname} unreadCount={unreadCount} className="sm:hidden" />
          <Button
            variant="tertiary"
            size="small"
            aria-label="Search"
            aria-keyshortcuts={SEARCH_SHORTCUT_ARIA}
            phoneSize="medium"
            isIconOnPhone
            onClick={() => setIsSearchOpen(true)}
          >
            <Search aria-hidden="true" />
            <Kbd aria-hidden="true" className="max-sm:hidden">
              {SEARCH_SHORTCUT_LABEL}
            </Kbd>
          </Button>
          <Box
            aria-hidden="true"
            as="span"
            surface="line-strong"
            className="mx-1 h-4 w-px max-sm:hidden"
          />
          <DaemonStatusIndicator />
          <PlanUsageIndicator />
        </HStack>
        <SearchDialog open={isSearchOpen} onOpenChange={setIsSearchOpen} />
      </Box>
    </>
  );
}
