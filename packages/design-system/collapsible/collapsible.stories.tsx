import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../button';
import { Icon } from '../icon';
import * as Collapsible from './collapsible';
import { ChevronDown } from 'lucide-react';
import { Box } from '../primitives';

const meta = {
  title: 'Components/Collapsible',
  component: Collapsible.Root,
  subcomponents: {
    'Collapsible.Trigger': Collapsible.Trigger,
    'Collapsible.Content': Collapsible.Content,
    'Collapsible.Fold': Collapsible.Fold,
  },
  args: { defaultOpen: false },
} satisfies Meta<typeof Collapsible.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Collapsible.Root {...args} className="max-w-md">
      <Collapsible.Trigger asChild>
        <Button variant="tertiary" size="small" className="group">
          Show the steps
          <Icon
            size="sm"
            icon={ChevronDown}
            className="transition-transform group-data-[state=open]:rotate-180"
          />
        </Button>
      </Collapsible.Trigger>
      <Collapsible.Content>
        <Box as="ol" variant="body" tone="prose" className="mt-2 list-decimal space-y-1 pl-8">
          <Box as="li">Read the merged pull requests</Box>
          <Box as="li">Group them by area</Box>
          <Box as="li">Post the summary</Box>
        </Box>
      </Collapsible.Content>
    </Collapsible.Root>
  ),
};

export const Open: Story = {
  ...Default,
  args: { defaultOpen: true },
};

export const Fold: Story = {
  render: function FoldStory() {
    const [isOpen, setIsOpen] = useState(true);
    return (
      <Box className="max-w-md">
        <Button variant="tertiary" size="small" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? 'Drop the card' : 'Bring the card back'}
        </Button>
        <Collapsible.Fold isOpen={isOpen}>
          {isOpen && (
            <Box as="p" variant="body" tone="prose" className="mt-2">
              The card folds shut with its last text, then leaves.
            </Box>
          )}
        </Collapsible.Fold>
      </Box>
    );
  },
};
