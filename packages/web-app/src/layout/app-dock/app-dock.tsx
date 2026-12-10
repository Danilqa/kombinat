import { Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Dock, Icon, Kbd, Tooltip } from 'design-system';
import { HStack } from 'design-system/primitives';
import { navItems, type NavItem } from '../nav-items';
import {
  SEARCH_SHORTCUT_ARIA,
  SEARCH_SHORTCUT_LABEL,
  SearchDialog,
  useSearchShortcut,
} from '../search-dialog';

type NavCurrent = 'page' | 'true';

function getNavCurrent(item: NavItem, pathname: string): NavCurrent | undefined {
  if (pathname === item.to) return 'page';
  return item.checkIsActive(pathname) ? 'true' : undefined;
}

export function AppDock() {
  const { pathname } = useLocation();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  useSearchShortcut(() => setIsSearchOpen(isOpen => !isOpen));
  return (
    <>
      <Dock.Root>
        <Dock.Bar aria-label="Main">
          {navItems.map(item => (
            <Dock.Item key={item.to} isActive={item.checkIsActive(pathname)}>
              <Link to={item.to} aria-current={getNavCurrent(item, pathname)}>
                <Icon icon={item.icon} size="lg" />
                <Dock.Label>{item.label}</Dock.Label>
              </Link>
            </Dock.Item>
          ))}
        </Dock.Bar>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Dock.Action
              aria-label="Search"
              aria-keyshortcuts={SEARCH_SHORTCUT_ARIA}
              onClick={() => setIsSearchOpen(true)}
            >
              <Icon icon={Search} size="lg" />
            </Dock.Action>
          </Tooltip.Trigger>
          <Tooltip.Content side="top" sideOffset={8}>
            <HStack align="center" gap="2">
              Search
              <Kbd>{SEARCH_SHORTCUT_LABEL}</Kbd>
            </HStack>
          </Tooltip.Content>
        </Tooltip.Root>
      </Dock.Root>
      <SearchDialog open={isSearchOpen} onOpenChange={setIsSearchOpen} />
    </>
  );
}
