import { Dock, Icon } from 'design-system';
import { DEMO_LINKS } from './demo-links';

export function SiteDock() {
  return (
    <Dock.Root>
      <Dock.Bar aria-label="Demo">
        {DEMO_LINKS.map(link => (
          <Dock.Item key={link.href} isActive={false}>
            <a href={link.href}>
              <Icon icon={link.icon} size="lg" />
              <Dock.Label>{link.label}</Dock.Label>
            </a>
          </Dock.Item>
        ))}
      </Dock.Bar>
    </Dock.Root>
  );
}
