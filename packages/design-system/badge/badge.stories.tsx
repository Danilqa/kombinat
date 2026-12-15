import { Icon } from '../icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './badge';
import { Webhook } from 'lucide-react';
import { HStack, Box } from '../primitives';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { children: 'Succeeded', variant: 'positive', size: 'medium' },
  argTypes: {
    variant: {
      control: 'select',
      options: ['positive', 'neutral', 'info', 'warning', 'negative', 'ghost'],
    },
    size: { control: 'inline-radio', options: ['medium', 'small'] },
  },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: args => (
    <HStack isWrapping align="center" gap="2">
      <Badge {...args} variant="positive">
        Succeeded
      </Badge>
      <Badge {...args} variant="neutral">
        Queued
      </Badge>
      <Badge {...args} variant="info">
        Running
      </Badge>
      <Badge {...args} variant="warning">
        Skipped
      </Badge>
      <Badge {...args} variant="negative">
        Failed
      </Badge>
      <Badge {...args} variant="ghost">
        Paused
      </Badge>
    </HStack>
  ),
};

export const Small: Story = {
  ...Variants,
  args: { size: 'small' },
};

export const WithIcon: Story = {
  args: {
    variant: 'neutral',
    children: (
      <>
        <Icon icon={Webhook} size="xs" />
        Webhook
      </>
    ),
  },
};

export const Mono: Story = {
  args: { variant: 'neutral', isMono: true, children: '0 9 * * 1' },
};

const BADGE_VARIANTS = ['positive', 'neutral', 'info', 'warning', 'negative', 'ghost'] as const;

export const AllVariants: Story = {
  render: () => (
    <Box className="space-y-3">
      {(['medium', 'small'] as const).map(size => (
        <HStack key={size} isWrapping align="center" gap="2">
          {BADGE_VARIANTS.map(variant => (
            <Badge key={variant} variant={variant} size={size}>
              {variant}
            </Badge>
          ))}
          <Badge variant="neutral" size={size} isMono>
            0 9 * * 1
          </Badge>
          <Badge variant="info" size={size}>
            <Icon icon={Webhook} size="xs" />
            Webhook
          </Badge>
        </HStack>
      ))}
    </Box>
  ),
};
