import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarDays, ChartColumn, History, Search, Waypoints, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Icon } from '../icon';
import { Box, Text } from '../primitives';
import * as Dock from './dock';

const ITEMS = [
  { label: 'Routines', icon: Workflow },
  { label: 'Flows', icon: Waypoints },
  { label: 'Runs', icon: History },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Insights', icon: ChartColumn },
];

function DockDemo() {
  const [active, setActive] = useState(ITEMS[0]?.label);
  return (
    <Box className="h-40">
      <Text as="p" variant="body" tone="muted">
        The dock floats over the bottom edge of the page.
      </Text>
      <Dock.Root>
        <Dock.Bar aria-label="Main">
          {ITEMS.map(item => (
            <Dock.Item key={item.label} isActive={item.label === active}>
              <a
                href={`#${item.label.toLowerCase()}`}
                aria-current={item.label === active ? 'page' : undefined}
                onClick={() => setActive(item.label)}
              >
                <Icon icon={item.icon} size="lg" />
                <Dock.Label>{item.label}</Dock.Label>
              </a>
            </Dock.Item>
          ))}
        </Dock.Bar>
        <Dock.Action aria-label="Search">
          <Icon icon={Search} size="lg" />
        </Dock.Action>
      </Dock.Root>
    </Box>
  );
}

const meta = {
  title: 'Components/Dock',
  component: Dock.Root,
  subcomponents: {
    'Dock.Bar': Dock.Bar,
    'Dock.Item': Dock.Item,
    'Dock.Label': Dock.Label,
    'Dock.Action': Dock.Action,
  },
} satisfies Meta<typeof Dock.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Navigation: Story = {
  args: { children: null },
  render: () => <DockDemo />,
};
