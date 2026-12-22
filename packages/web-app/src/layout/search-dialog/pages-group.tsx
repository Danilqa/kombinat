import { Command } from 'design-system';
import { Text } from 'design-system/primitives';
import type { NavItem } from '../nav-items';
import { toPageValue } from './command-values';

interface PagesGroupProps {
  pages: NavItem[];
  onOpen: (path: string) => void;
}

export function PagesGroup({ pages, onOpen }: PagesGroupProps) {
  if (pages.length === 0) return null;
  return (
    <Command.Group heading="Pages">
      {pages.map(item => (
        <Command.Item key={item.to} value={toPageValue(item)} onSelect={() => onOpen(item.to)}>
          <item.icon aria-hidden="true" />
          <Text tone="fg">{item.label}</Text>
        </Command.Item>
      ))}
    </Command.Group>
  );
}
