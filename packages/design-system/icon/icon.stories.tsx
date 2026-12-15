import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../button';
import { Icon } from './icon';
import { HStack, VStack } from '../primitives';

const meta = {
  title: 'Components/Icon',
  component: Icon,
  args: { icon: Play, size: 'md', tone: 'current', weight: 'regular' },
  argTypes: {
    icon: { control: false },
    size: { control: 'inline-radio', options: ['2xs', 'xs', 'sm', 'md'] },
    tone: {
      control: 'select',
      options: [
        'current',
        'fg',
        'secondary',
        'muted',
        'faint',
        'positive',
        'negative',
        'warning',
        'info',
      ],
    },
    weight: { control: 'inline-radio', options: ['regular', 'bold'] },
    spin: { control: 'inline-radio', options: ['none', 'regular', 'slow'] },
    nudge: { control: 'inline-radio', options: ['none', 'left', 'right'] },
    isPending: { control: 'boolean' },
  },
} satisfies Meta<typeof Icon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <HStack tone="fg" align="center" gap="4">
      <Icon icon={Check} size="2xs" />
      <Icon icon={Check} size="xs" />
      <Icon icon={Check} size="sm" />
      <Icon icon={Check} size="md" />
    </HStack>
  ),
};

export const Tones: Story = {
  render: () => (
    <HStack align="center" gap="4">
      <Icon icon={RotateCcw} size="md" tone="fg" />
      <Icon icon={RotateCcw} size="md" tone="secondary" />
      <Icon icon={RotateCcw} size="md" tone="muted" />
      <Icon icon={RotateCcw} size="md" tone="faint" />
      <Icon icon={RotateCcw} size="md" tone="positive" />
      <Icon icon={RotateCcw} size="md" tone="negative" />
      <Icon icon={RotateCcw} size="md" tone="warning" />
      <Icon icon={RotateCcw} size="md" tone="info" />
    </HStack>
  ),
};

export const Spinning: Story = {
  render: () => (
    <HStack tone="muted" align="center" gap="4">
      <Icon icon={Loader} size="sm" spin="regular" />
      <Icon icon={Loader} size="sm" spin="slow" />
    </HStack>
  ),
};

export const LineAligned: Story = {
  render: () => (
    <HStack as="p" variant="body" tone="fg" align="start" gap="2" className="max-w-xs">
      <Icon icon={ChevronDown} size="md" tone="info" isLineAligned className="shrink-0" />
      The icon centres on the first line of a text that wraps onto a second line.
    </HStack>
  ),
};

export const Pending: Story = {
  render: () => (
    <HStack align="center" gap="2">
      <Button size="small">
        <Icon icon={Play} size="sm" isFilled />
        Run now
      </Button>
      <Button size="small" aria-disabled="true">
        <Icon icon={Play} size="sm" isFilled isPending />
        Running
      </Button>
    </HStack>
  ),
};

export const Nudge: Story = {
  render: () => (
    <HStack align="center" gap="1">
      <Button variant="tertiary" size="icon-small" aria-label="Previous week">
        <Icon size="sm" icon={ChevronLeft} nudge="left" />
      </Button>
      <Button variant="tertiary" size="icon-small" aria-label="Next week">
        <Icon size="sm" icon={ChevronRight} nudge="right" />
      </Button>
      <Button size="small">
        <Icon icon={Play} size="sm" isFilled nudge="right" />
        Run now
      </Button>
    </HStack>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <VStack tone="fg" gap="3">
      <HStack align="center" gap="4">
        <Icon icon={Check} size="2xs" />
        <Icon icon={Check} size="xs" />
        <Icon icon={Check} size="sm" />
        <Icon icon={Check} size="md" />
        <Icon icon={Check} size="md" weight="bold" />
      </HStack>
      <HStack align="center" gap="4">
        <Icon icon={RotateCcw} size="md" tone="secondary" />
        <Icon icon={RotateCcw} size="md" tone="muted" />
        <Icon icon={RotateCcw} size="md" tone="positive" />
        <Icon icon={RotateCcw} size="md" tone="negative" />
        <Icon icon={RotateCcw} size="md" tone="warning" />
        <Icon icon={RotateCcw} size="md" tone="info" />
      </HStack>
      <HStack align="center" gap="4">
        <Icon icon={Play} size="md" isFilled />
        <Icon icon={Play} size="md" isFilled isPending />
        <Icon icon={Loader} size="md" spin="slow" />
        <Icon icon={ChevronLeft} size="md" nudge="left" />
        <Icon icon={ChevronRight} size="md" nudge="right" />
      </HStack>
    </VStack>
  ),
};
