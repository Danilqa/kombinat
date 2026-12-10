import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button';
import { SlidingPill } from './sliding-pill';
import { useState } from 'react';
import { Box, HStack } from '../primitives';

const ITEMS = ['Routines', 'Runs', 'Calendar', 'Insights'];

function NavDemo() {
  const [active, setActive] = useState(ITEMS[0]);
  return (
    <Box aria-label="Main" as="nav" className="relative w-fit">
      <SlidingPill activeSelector="[data-active]" />
      <HStack as="ul" align="center" gap="1">
        {ITEMS.map(item => (
          <Box as="li" key={item}>
            <Button
              variant="tertiary"
              size="small"
              isActive={item === active}
              aria-current={item === active ? 'page' : undefined}
              className="relative bg-transparent interactive:hover:bg-transparent interactive:active:bg-transparent"
              onClick={() => setActive(item)}
            >
              {item}
            </Button>
          </Box>
        ))}
      </HStack>
    </Box>
  );
}

const meta = {
  title: 'Components/SlidingPill',
  component: SlidingPill,
  args: { activeSelector: '[data-active]' },
} satisfies Meta<typeof SlidingPill>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Navigation: Story = {
  render: () => <NavDemo />,
};
